const isLogin = async(req,res,next)=>{
    try {
        if(!req.session.user_id){
            return res.redirect('/login');  // Change this to your login route
        }
        next();
    } catch (error) {
        console.log(error.message);
        return res.redirect('/login');
    }
}

const isLogout = async(req,res,next)=>{
    try {
        if(req.session.user_id){
            return res.redirect('/home');
        }
        next();
    } catch (error) {
        console.log(error.message);
        return res.redirect('/login');
    }
}



module.exports = {
    isLogin,
    isLogout
}