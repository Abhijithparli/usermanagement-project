
//const User = require("../models/userModel");

const bcrypt = require("bcrypt");
const randomstring = require("randomstring");

const seccurePassword = async (password) => {
  try {
    const passwordHash = await bcrypt.hash(password, 10);
    return passwordHash;
  } catch (error) {
    console.log(error.message);
  }
};

const loadLogin = async (req, res) => {
  try {
    res.render("login");
  } catch (error) {
    console.log(error.message);
  }
};

const verifyLogin = async (req, res) => {
  try {
    const email = req.body.email;
    const password = req.body.password;
    const userData = await User.findOne({ email: email });

    if (userData) {
      const passwordMatch = await bcrypt.compare(password, userData.password);

      if (passwordMatch) {
        if (userData.is_admin === 0) {
          res.render("login", { message: "Email and password is incorrect" });
          return;
        } else {
          req.session.user_id = userData._id;
          res.redirect("/admin/home");
          return;
        }
      } else {
        res.render("login", { message: "Email and password is incorrect" });
        return;
      }
    } else {
      res.render("login", { message: "Email and password is incorrect" });
      return;
    }
  } catch (error) {
    console.log(error.message);
  }
};

// admin dashboard
const loadDashboard = async (req, res) => {
  try {
    const userData = await User.findById({ _id: req.session.user_id });

    if (userData.is_admin === 0) {
      return res.redirect("/");
    }

    res.render("home", { admin: userData });
  } catch (error) {
    console.log(error.message);
  }
};

const logout = async (req, res) => {
  try {
    req.session.destroy();
    res.redirect("/admin");
  } catch (error) {
    console.log(error.message);
  }
};

const adminDashboard = async (req, res) => {
  try {
    const checkData = await User.findById({ _id: req.session.user_id });

    if (checkData.is_admin === 0) {
      return res.redirect("/");
    }

    // Retrieve search term from query parameters
    const search = req.query.search || ''; // Default to empty string if no search term

    // Build the query object for the search
    let query = { is_admin: 0 }; // Default to all non-admin users

    if (search) {
      // Case-insensitive search for name, email, and phone
      query = {
        ...query,
        $or: [
          { name: { $regex: new RegExp(search, 'i') } },
          { email: { $regex: new RegExp(search, 'i') } },
          { phone: { $regex: new RegExp(search, 'i') } }
        ]
      };
    }

    // Find users based on the search query
    const userData = await User.find(query);

    const message = req.session.message || null;
    req.session.message = null;

    res.render("dashboard", { users: userData, message: message, search: search });
  } catch (error) {
    console.log(error.message);
  }
};


//controler for creating new user

const newUserLoad = async (req, res) => {
  try {
    const message = req.query.message
    ? { text: req.query.message, type: req.query.type || "info" }
    : null;

    res.render("new-user", { message });
  } catch (error) {
    console.log(error.message);
  }
};

// new user post method handling
const addUser = async (req, res) => {
  try {
    const name = req.body.name;
    const email = req.body.email;
    const phone = req.body.phone;
    const image = req.file.filename;

    const existingUser = await User.findOne({ $or: [{ email:email }, { phone: phone }], });
    if (existingUser) {
      return res.redirect(`/admin/new-user?message=Email or phone number already in use`);
    }

    // Validate image upload
    if (!req.file) {
      return res.render("new-user", {
        message: { text: "Image is required", type: "error" },
      });
    }

    const allowedMimeTypes = ["image/jpeg", "image/png", "image/jpg"];
    const maxFileSize = 2 * 1024 * 1024; // 2MB

    if (!allowedMimeTypes.includes(req.file.mimetype)) {
      return res.render("new-user", {
        message: { text: "Only JPG, JPEG, and PNG files are allowed", type: "error" },
      });
    }

    if (req.file.size > maxFileSize) {
      return res.render("new-user", {
        message: { text: "Image size should not exceed 2MB", type: "error" },
      });
    }

    const password = randomstring.generate(8);

    const spassword = await seccurePassword(password);

    const user = new User({
      name: name,
      email: email,
      phone: phone,
      image: image,
      password: spassword,
      is_admin: 0,
    });

    const userData = await user.save();

    if (userData) {
      return res.redirect(
        `/admin/new-user?message=New user added successfully`
      );
    } else {
      return res.redirect(
        `/admin/new-user?message=Something went wrong, please try again`
      );
    }
  } catch (error) {
    console.log(error.message);
    res.render("new-user", { message: "Something Wrong" });
  }
};

// edit user details

const editUserLoad = async (req, res) => {
  try {
    const id = req.query.id;
    const userData = await User.findById({ _id: id });

    const message = req.session.message || null;
    req.session.message = null;

    if (userData) {
      res.render("edit-user", { user: userData, message: message });
    } else {
      res.redirect("/admin/dashboard");
    }
  } catch (error) {
    console.log(error.message);
  }
};

// update user controller
const updateUsers = async (req, res) => {
  try {

    const email = req.body.email;
    const phone = req.body.phone;
    const existingUser = await User.findOne({ $or: [{ email:email }, { phone: phone }], });
    
    if (existingUser) {
      return res.redirect(`/admin/new-user?message=Email or phone number already in use, create new user`);
    }

    await User.findByIdAndUpdate(
      { _id: req.body.id },
      {
        $set: {
          name: req.body.name,
          email: req.body.email,
          phone: req.body.phone,
          is_verified: req.body.verify,
        },
      }
    );

    req.session.message = {
      type: "success",
      text: "User details updated successfully!",
    };
    res.redirect(`/admin/edit-user?id=${req.body.id}`);
  } catch (error) {
    console.log(error.message);
    req.session.message = {
      type: "error",
      text: "An error occurred. Please try again.",
    };
    res.redirect(`/admin/edit-user?id=${req.body.id}`);
  }
};

// delete user controller

const deleteUser = async (req, res) => {
  try {
    const id = req.query.id;

    await User.deleteOne({ _id: id });

    req.session.message = "User has been successfully deleted!";

    return res.redirect("/admin/dashboard");
  } catch (error) {
    console.log(error.message);

    req.session.message = "Something went wrong. Please try again.";
    res.redirect("/admin/dashboard");
  }
};

module.exports = {
  loadLogin,
  verifyLogin,
  loadDashboard,
  logout,
  adminDashboard,
  newUserLoad,
  addUser,
  editUserLoad,
  updateUsers,
  deleteUser,
};
