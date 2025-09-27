const express = require("express");
const admin_route = express();

const config = require('../config/config');

const session = require("express-session");
admin_route.use(session({
    secrect:config.sessionSecret,
    resave: false,
    saveUninitialized: true
}))

const bodyparser = require('body-parser');
admin_route.use(bodyparser.json());
admin_route.use(bodyparser.urlencoded({extended:true}));

admin_route.set('view engine', 'ejs');
admin_route.set('views','./views/admin');

const multer = require('multer');
const path = require('path');
const storage = multer.diskStorage({
    destination: function(req,file,cb){
        cb(null,path.join(__dirname,'../public/userImages'));

    },
    filename: function(req,file,cb){
        const name = Date.now() + '_' + file.originalname;
        cb(null,name);
    }
});


const upload = multer({storage:storage});
admin_route.use(express.static('public'));



// accessing the admin controller
const adminController = require('../controllers/adminController');

// accessing the auth middleware
const auth = require('../middleware/adminAuth');

// creating the login route for admin
admin_route.get('/',auth.isLogout,adminController.loadLogin);


admin_route.post('/',adminController.verifyLogin);

admin_route.get('/home',auth.isLogin,adminController.loadDashboard);

admin_route.get('/logout',auth.isLogin,adminController.logout)


admin_route.get('/dashboard',auth.isLogin,adminController.adminDashboard);

// route for creating a new user
admin_route.get('/new-user',auth.isLogin,adminController.newUserLoad);

admin_route.post('/new-user',upload.single('image'),adminController.addUser); 

// rouute to edit the user
admin_route.get('/edit-user',auth.isLogin,adminController.editUserLoad);

admin_route.post('/edit-user',adminController.updateUsers);   

admin_route.get('/delete-user',adminController.deleteUser);


admin_route.get('*', function(req,res){

    res.redirect('/admin')
});  

module.exports = admin_route;