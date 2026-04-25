

document.addEventListener("DOMContentLoaded", function() {
    const tabs = document.querySelectorAll(".tab");
    const registerBlock = document.getElementById("form-register-block");
    const loginBlock = document.getElementById("form-login-block");


    if (tabs.length > 0) {
        tabs.forEach(tab => {
            tab.addEventListener("click", function() {
                const target = this.getAttribute("data-target");

                if (target === "login") {
                    if (registerBlock) registerBlock.style.display = "none";
                    if (loginBlock) loginBlock.style.display = "flex"; 
                } else if (target === "register") {
                    if (loginBlock) loginBlock.style.display = "none";
                    if (registerBlock) registerBlock.style.display = "flex";
                }
            });
        });
    }
});