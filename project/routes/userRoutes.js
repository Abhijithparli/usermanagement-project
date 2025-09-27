const express = require("express");
const user_route = express();
const bodyParser = require('body-parser');
const multer = require('multer');
const path = require('path');
const session = require('express-session');
const config = require('../config/config');
const auth = require('../middleware/auth');

user_route.set('view engine', 'ejs');
user_route.use(bodyParser.json());
user_route.use(bodyParser.urlencoded({ extended: true }));
user_route.set('views', './views/users');


user_route.use(
    session({
        secret: config.sessionSecret,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: false, 
            maxAge: 24 * 60 * 60 * 1000 
        },
        name: 'sessionId'
    })
);

// Cache control middleware
user_route.use((req, res, next) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    next();
});


const storage = multer.diskStorage({
    destination: function(req, file, cb) {
        cb(null, path.join(__dirname, '../public/userImages'));
    },
    filename: function(req, file, cb) {
        const name = Date.now() + '_' + file.originalname;
        cb(null, name);
    }
});

const upload = multer({ storage: storage });

user_route.use(express.static('public'));


const userController = require('../controllers/userController');

// get request to the register route to lead it
user_route.get('/register',auth.isLogout,userController.loadRegister);

// getting the data from the post method from the user
user_route.post('/register',upload.single('image'),userController.insertUser);

// handling the get request from the user
user_route.get('/',auth.isLogout,userController.loginLoad);
user_route.get('/login',auth.isLogout,userController.loginLoad);

// making the post request to the home page
user_route.post('/login',userController.verifyLogin);
user_route.post('/',userController.verifyLogin);

user_route.get('/home',auth.isLogin,userController.loadHome);
 

// logout route
user_route.get('/logout',auth.isLogin,userController.userLogout);

// edit the user details

user_route.get('/edit',auth.isLogin,userController.editload);   

user_route.post('/edit',upload.single('image'),userController.updateProfile);


module.exports = user_route;   