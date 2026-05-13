import { getCSRFToken, renderErrors ,showLoginForm } from './auth.js'

document.addEventListener('submit', function(event) {
    
    // Перевіряємо, чи подія submit відбулася саме на формі з id="confirm-form"
    if (event.target && event.target.id === 'confirm-form') {
        event.preventDefault(); // Зупиняємо стандартну відправку
        
        const form = event.target;
        const formData = new FormData(form);
        console.log(getCSRFToken() + '-------------');
        fetch(form.action, {
            method : 'POST',
            // credentials: 'same-origin', // розкоментуй, якщо потрібно для CSRF
            headers: {
                'X-CSRFToken': getCSRFToken(),
                'X-Requested-With': 'XMLHttpRequest'
            },
            body: formData
        })
        .then(async response => {
            const data = await response.json();
            if (!response.ok) {
                throw data;
            }
            return data;
        })
        .then(data => {
            let conteinerErrors = document.getElementById('register-errors'); // Перевір, чи точно 'register-errors', а не 'confirm-errors'
            if (conteinerErrors) {
                conteinerErrors.innerHTML = '';
                let p = document.createElement('p');
                p.textContent = data.message;
                conteinerErrors.appendChild(p);
            }

            setTimeout(() => {
                form.reset();
                showLoginForm(); 
            }, 2000);

        })
        .catch(data => {
            if (data.errors){
                renderErrors('confirm-errors', data.errors);
            }
            console.log(data.errors);
        });
    }
});