const User = require("../models/userModel");
const bcrypt = require("bcrypt");

// creating a hashed password for the user when registering to store at the database
const seccurePassword = async (password) => {
  try {
    const passwordHash = await bcrypt.hash(password, 10);
    return passwordHash;
  } catch (error) {
    console.log(error.message);
  }
};

// loading the registration page to the user when the /register route is accessed
const loadRegister = async (req, res) => {
  try {
    const message = req.query.message
    ? { text: req.query.message, type: req.query.type || "info" }
    : null;

    res.render("registration", { message });
  } catch (error) {
    console.log(error.message);
  }
};

// function to handle the post method data to from the register route
const insertUser = async (req, res) => {
  try {
    const { email, phone, password } = req.body;

    // Check if a user with the same email or phone already exists
    const existingUser = await User.findOne({
      $or: [{ email:email }, { phone: phone }],
    });

    if (existingUser) {
      return res.redirect(
        `/register?message=User with this email or phone already exists&type=error`
      );
    }


    // Validate image upload
    if (!req.file) {
      return res.render("registration", {
        message: { text: "Image is required", type: "error" },
      });
    }

    const allowedMimeTypes = ["image/jpeg", "image/png", "image/jpg"];
    const maxFileSize = 2 * 1024 * 1024; // 2MB

    if (!allowedMimeTypes.includes(req.file.mimetype)) {
      return res.render("registration", {
        message: { text: "Only JPG, JPEG, and PNG files are allowed", type: "error" },
      });
    }

    if (req.file.size > maxFileSize) {
      return res.render("registration", {
        message: { text: "Image size should not exceed 2MB", type: "error" },
      });
    }

    const spassword = await seccurePassword(password);
    const user = new User({
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone,
      image: req.file.filename,
      password: spassword,
      is_admin: 0,
    });

    
    const userData = await user.save();

    if (userData) {
      res.render("registration", {
        message: { text: "Your Registration has been Successful", type: "success" },
      });
    } else {
      res.render("registration", { message: { text: "Your Registration has Failed", type: "error" },
      });
    }
  } catch (error) {
    console.log(error.message);
  }
};

//login route is creating

const loginLoad = async (req, res) => {
  try {
    const errorMessage = req.session.errorMessage || undefined;
    // Clear the error message after rendering
    delete req.session.errorMessage;

    res.render("login", {
      message: errorMessage,
    });
  } catch (error) {
    console.log(error.message);
    res.render("login", {
      message: "An error occurred",
    });
  }
};


// credential checking for the post request from the user
const verifyLogin = async (req, res) => {
  try {
    const email = req.body.email;
    const password = req.body.password;

    const userData = await User.findOne({ email: email });

    if (userData) {
      const passwordMatch = await bcrypt.compare(password, userData.password);

      if (passwordMatch) {
        if (userData.is_admin === 1) {
          return res.redirect('/login?error=Admin cannot log in through the user login page');
        }

        req.session.user_id = userData._id;
        return res.redirect("/home");
      } else {
        // Store error message in session
        req.session.errorMessage = 'Email or password is incorrect';
        return res.redirect('/login');
      }
    } else {
      // Store error message in session
      req.session.errorMessage = 'Email or password is incorrect';
      return res.redirect('/login');
    }
  } catch (error) {
    console.log(error.message);
    req.session.errorMessage = 'An error occurred';
    return res.redirect('/login');
  }
};


// rendering the home page to the user on the /home route request
const loadHome = async (req, res) => {
  try {
    const userData = await User.findById({ _id: req.session.user_id });
    if (userData.is_admin === 1) {
      return res.redirect("/admin/home");
    }
    res.render("home", { user: userData });
  } catch (error) {
    console.log(error.message);
  }
};

// logout handling
const userLogout = async (req, res) => {
  try {
    // Clear session data first
    req.session.user_id = null;

    // Destroy session and handle cookie cleanup
    req.session.destroy((err) => {
      if (err) {
        console.log("Session destruction error:", err.message);
        return res.redirect("/home");
      }

      // Clear session cookie
      res.clearCookie("sessionId");

      // Force clear any other related cookies
      res.clearCookie("connect.sid"); // Clear default Express session cookie

      // Prevent caching of logout response
      res.set({
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
        Pragma: "no-cache",
        Expires: "0",
      });

      // Immediate redirect to login
      return res.redirect("/login");
    });
  } catch (error) {
    console.log("Logout error:", error.message);
    return res.redirect("/home");
  }
};

// controoler to edit the user details

const editload = async (req, res) => {
  try {
    const id = req.query.id;
    const userData = await User.findById({ _id: id });

    if (userData) {
      res.render("edit", {
        user: userData,
        message: req.query.message
          ? { text: req.query.message, type: req.query.type }
          : null,
      });
    } else {
      res.redirect("/home");
    }
  } catch (error) {
    console.log(error.message);
  }
};

// user profile update controller

const updateProfile = async (req, res) => {
  try {
    if (req.file) {
      const userData = await User.findByIdAndUpdate(
        { _id: req.body.user_id },
        {
          $set: {
            name: req.body.name,
            email: req.body.email,
            phone: req.body.phone,
            image: req.file.filename,
          },
        }
      );
    } else {
      const userData = await User.findByIdAndUpdate(
        { _id: req.body.user_id },
        {
          $set: {
            name: req.body.name,
            email: req.body.email,
            phone: req.body.phone,
          },
        }
      );
    }

    setTimeout(() => {
      res.redirect(
        `/edit?id=${req.body.user_id}&message=Profile updated successfully&type=success`
      );
    }, 3000);
  } catch (error) {
    console.log(error.message);
  }
};

module.exports = {
  loadRegister,
  insertUser,
  loginLoad,
  verifyLogin,
  loadHome,
  userLogout,
  editload,
  updateProfile,
};
