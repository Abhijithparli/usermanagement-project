const mongoose = require("mongoose");
const express = require("express");
const session = require("express-session"); 
const nocache = require("nocache"); 
const config = require('./config/config');
const dotenv = require('dotenv');

dotenv.config();

mongoose.connect("mongodb://127.0.0.1:27017/user_management_system");
const app = express();


app.use(session({
    secret: config.sessionSecret, 
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 24 * 60 * 60 * 1000, 
        secure: false, 
        
        httpOnly: true
    }
}));

// Add nocache middleware
app.use(nocache());

app.set('view engine', 'ejs');
app.set('views', './views/users');

// for user routes
const userRoute = require('./routes/userRoutes');
app.use('/', userRoute);

// for admin routes
const adminRoute = require('./routes/adminRoute');
app.use('/admin', adminRoute);

// 404 handling
app.use("*", (req, res) => {
    res.status(404).render("404", {
        user: req.session.user || null,
    });
});

const port = process.env.PORT || 5000;
// running the server
app.listen(port, () => {
    console.log(`listening to the server on http://localhost:${port}`);
});