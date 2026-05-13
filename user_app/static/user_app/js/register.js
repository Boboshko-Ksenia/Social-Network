import { getCSRFToken, showRegisterForm, showLoginForm, renderErrors , showByEmailSend} from './auth.js'





document.getElementById('register-form').addEventListener(
    'submit',
    function(event){
        event.preventDefault()
        const form = event.target
        const formData = new FormData(form)

        fetch(form.action, {
            method : 'POST',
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
            let conteinerErrors = document.getElementById('register-errors')
            conteinerErrors.innerHTML = ''
            let p = document.createElement('p')
            p.textContent = data.message
            conteinerErrors.appendChild(p)

            setTimeout(() => {
                form.reset()
                showByEmailSend(true)
            }, 2000)

        })
        .catch(data => {
            if (data.errors){
                renderErrors('register-errors', data.errors)
            }
            console.log(data.errors)
        })
    }
)

