import { getCSRFToken, renderErrors, showLoginForm } from './auth.js'

document.getElementById('login-form').addEventListener(
    'submit',
    function(event){
        event.preventDefault()
        const form = event.target
        const formData = new FormData(form)
        console.log(getCSRFToken() + '-------------')
        fetch(form.action, {
            method : 'POST',
            credentials:'same-origin', 
            headers: {
                'X-CSRFToken': getCSRFToken(),
                'X-Requested-With': 'XMLHttpRequest'
            },
            body: formData
        })
        .then(async response => {
            const data = await response.json()
            if (!response.ok){ //якщо статус не 200 то програме перейде до catch
                throw data // throw аналог raise python, в data зберігається відповідь від сервера + помилки при валідації даних форми на сервері
            }
            return data
        })
        .then(data => {
            let conteinerErrors = document.getElementById('login-errors')
            conteinerErrors.innerHTML = ''
            let p = document.createElement('p')
            p.textContent = data.message
            conteinerErrors.appendChild(p)

            setTimeout(() => {
                form.reset()
                localStorage.setItem('firstAuth', 'true');
                window.location.href = '/';
            }, 2000)

        })
        .catch(data => {
            if (data.errors){
                renderErrors('login-errors', data.errors)
            }
            console.log(data.errors)
        })
    }
)