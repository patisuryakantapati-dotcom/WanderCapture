function generateCaptcha() {
    let chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let captcha = "";
    
    for (let i = 0; i < 6; i++) {
        captcha += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    document.getElementById("captcha").innerText = captcha;
}

function validateCaptcha() {
    let generated = document.getElementById("captcha").innerText;
    let userInput = document.getElementById("captchaInput").value;

    if (generated !== userInput) {
        alert("Captcha is incorrect!");
        generateCaptcha();
        return false;
    }

    return true;
}

window.onload = generateCaptcha;