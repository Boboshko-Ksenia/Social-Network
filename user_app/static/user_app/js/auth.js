
export function getCSRFToken(){
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        
        const cookies = document.cookie.split(';');
        for (let found = 0; found < cookies.length; found++) {
            const cookie = cookies[found].trim();
            
            if (cookie.substring(0, 10) === 'csrftoken=') {
                
                cookieValue = decodeURIComponent(cookie.substring(10));
                break;
            }
        }
    }
    return cookieValue;
}

export function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let found = 0; found < cookies.length; found++) {
            const cookie = cookies[found].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}









export function showRegisterForm(){

    
    document.querySelector(".section-register").style.cssText = 'display: flex;'
    document.querySelector(".section-login").style.display = 'none'
    document.querySelector('.section-register nav').firstElementChild.style.cssText = 'border-bottom: 2px solid #543C52'
    
    
    
    if (document.querySelector(".section-register")) {
        document.querySelector(".section-confirm").style.display = 'none'
    }
}
showRegisterForm()

export function showLoginForm(){
    
    document.querySelector(".section-register").style.display = 'none'
    document.querySelector(".section-login").style.display = 'flex'
    document.querySelector('.section-login nav').lastElementChild.style.cssText = 'border-bottom: 2px solid #543C52'
    
    if (document.querySelector(".section-confirm")) {
        document.querySelector(".section-confirm").style.display = 'none'
    }
    
}




//export function showConfirmEmailForm(){
//    
//    document.querySelector(".section-confirm").style.display = 'flex'
//    document.querySelector(".section-register").style.display = 'none'
//    document.querySelector(".section-login").style.display = 'none'
//}


export function showByEmailSend(emailSend) {
    const confirmBlock = document.querySelector(".section-confirm")
    const registerBlock = document.querySelector(".section-register")
    const loginBlock = document.querySelector(".section-login")
    

    if (emailSend) {
        confirmBlock.style.display = "flex"
        registerBlock.style.display = "none"
        loginBlock.style.display = "none"
    }
}
document.getElementById('register').addEventListener(
        'click',
        function(){
            
            showRegisterForm()
        }
    )

 
document.getElementById('login').addEventListener(
    'click',
    function(){
        showLoginForm()
    }
)

initOtp()



export function initOtp() {
    const realInput = document.querySelector('.input-confirm');
    const boxes = document.querySelectorAll('.otp-box');

    if (!realInput || !boxes.length) return;

    const updateBoxes = () => {
        const val = realInput.value;
        const isFocused = document.activeElement === realInput;

        boxes.forEach((box, index) => {
            box.textContent = val[index] || '';
            box.classList.toggle('active', isFocused && index === val.length);
        });
    };

    realInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\D/g, '');
        updateBoxes();
    });

    realInput.addEventListener('focus', updateBoxes);
    realInput.addEventListener('blur', updateBoxes);

    updateBoxes();
}






export function renderErrors(containerId, errors){
    let conteinerErrors = document.getElementById(containerId)
    conteinerErrors.innerHTML = ''
    for (let fieldName in errors){
        errors[fieldName].forEach(errorObj => {
            let p = document.createElement('p')
            p.textContent = errorObj.message
            conteinerErrors.appendChild(p)
        })
    }
}



const isEmailSent = getCookie('email_send')
console.log('Значення куки email_send:', isEmailSent)
if (isEmailSent === 'true') {
    console.log("Кука знайдена! Користувач чекає на підтвердження пошти.")
    
    showByEmailSend(true)

} 