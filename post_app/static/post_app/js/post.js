import { getCSRFToken} from "./post_create.js"

const openBtn = document.getElementById('open-modal-btn');
const closeBtn = document.getElementById('close-modal-btn');
const modal = document.getElementById('post-modal');
const overlay = document.getElementById('modal-overlay');

const modal_tag = document.getElementById('modal-container_tag');


openBtn.addEventListener('click', () => {
    const textarea = document.querySelector('.post-input-field');
    const contentField = document.getElementById('id_content');
    if (textarea && contentField) {
        contentField.value = textarea.value;
    }
    modal.classList.add('modal--open');
    overlay.classList.add('overlay--open');
    modal_tag.classList.remove('modal--open_tg');
});

[closeBtn, overlay].forEach(el => {
    el.addEventListener('click', () => {
        modal.classList.remove('modal--open');
        overlay.classList.remove('overlay--open');
        modal_tag.classList.remove('modal--open_tg');
    });
});





// Кнопка плюс додає ще одне поле для посилання.
document.getElementById("add-link").addEventListener("click", function () {
    const row = document.createElement("div");
    row.className = "link-input-row";
    row.style.marginTop = "0.5rem"; // Робимо невеликий відступ від попереднього посилання

    const input = document.createElement("input");
    input.type = "url";
    input.name = "links";
    input.placeholder = "https://example.com";
    input.className = "link-input"; 

    row.appendChild(input);
    document.getElementById("links-list").appendChild(row);
});





document.getElementById("post-create-form").addEventListener("submit", function (e) {
    e.preventDefault();

    const form = e.target;
    const formData = new FormData(form);

    fetch(form.action, {
        method: "POST",
        headers: {
            "X-CSRFToken": getCSRFToken(),
            "X-Requested-With": "XMLHttpRequest",
        },
        body: formData,
    })
        .then(async (response) => {
        
            const data = await response.json();
            if (!response.ok) {
                throw data;
            }
            return data;
        })
        .then((data) => {
            
            if (data.redirect_url) {
                window.location.href = data.redirect_url;
            }
        })
        .catch((data) => {
            
            if (data.errors) {
                renderErrors(data.errors);
            }
        });
});




const imageUpload = document.getElementById('id_images');
const preview = document.getElementById('images-preview');

imageUpload.addEventListener('change', () => {

        preview.innerHTML = '';

        Array.from(imageUpload.files).forEach(file => {

            const reader = new FileReader();

            reader.onload = e => {

                const wrapper = document.createElement('div');

                wrapper.className = 'image-preview-item';

                wrapper.innerHTML = `

                    <img src="${e.target.result}" alt="preview">

                    <button type="button" class="image-remove-btn">🗑</button>

                `;

                wrapper.querySelector('.image-remove-btn')

                       .addEventListener('click', () => wrapper.remove());

                preview.appendChild(wrapper);

            };

            reader.readAsDataURL(file);

        });

    });


function updateTagsInContent() {
    const contentField = document.getElementById('id_content')
    const checked = [...document.querySelectorAll('#tags-list input[type="checkbox"]:checked')]
        .map(cb => '#' + cb.parentElement.textContent.trim().replace(/^#/, ''))
        .join(' ')

    const text = contentField.value.replace(/\n\n#.*$/s, '').trimEnd()
    contentField.value = checked ? text + '\n\n' + checked : text
}

document.getElementById('tags-list').addEventListener('change', (e) => {
    if (e.target.type === 'checkbox') updateTagsInContent()
})





document.getElementById('add-tag-btn_modal').addEventListener('click', () => {
    console.log('clicked');
    const modal = document.getElementById('post-modal');
    const overlay = document.getElementById('modal-overlay');
    const modal_tag = document.getElementById('modal-container_tag');

    modal.classList.remove('modal--open');

    modal_tag.classList.add('modal--open_tg');
    
})

const closeBtn_tag = document.querySelector('.close-btn');
const overlay_tag = document.getElementById('modal-overlay');



[closeBtn_tag, overlay_tag].forEach(el => {
    el.addEventListener('click', () => {
        modal.classList.add('modal--open');
        
        modal_tag.classList.remove('modal--open_tg');
    });
});



document.getElementById('add-tag-btn').addEventListener('click', () => {
    

    const input = document.getElementById('new-tag-input')
    const name = input.value.trim()
    if (!name) return

    fetch('/post/tags/create/', {
        method: 'POST',
        headers: {
            'X-CSRFToken': getCSRFToken(),
            'X-Requested-With': 'XMLHttpRequest',
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: `name=${encodeURIComponent(name)}`
    })
    .then(r => r.json())
    .then(data => {
        if (data.error) return
        const tagsList = document.getElementById('tags-list')
        const label = document.createElement('label')
        label.className = 'tag-label'
        label.innerHTML = `<input type="checkbox" name="tags" value="${data.id}" checked> #${data.name}`
        tagsList.appendChild(label)
        input.value = ''
        updateTagsInContent()
    })
})


document.querySelectorAll('.like-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        console.log('btn.dataset.url', btn.dataset.url);
        fetch(btn.dataset.url, {
            method: 'POST',
            headers: {
                'X-CSRFToken': getCSRFToken(),
                'X-Requested-With': 'XMLHttpRequest'
            }
        })
        .then(r => r.json())
        .then(data => {
            btn.classList.toggle('liked', data.liked)
            btn.querySelector('.like-count').textContent = data.count + ' Вподобань'
        })
    })
})



// Показуємо помилки, які backend повертає у JSON-форматі.
function renderErrors(errors) {
    const errorsContainer = document.getElementById("post-errors");
    errorsContainer.innerHTML = "";

    for (const fieldName in errors) {
        errors[fieldName].forEach((errorObj) => {
            const p = document.createElement("p");
            p.textContent = `${fieldName}: ${errorObj.message}`;
            p.style.color = "red";
            errorsContainer.appendChild(p);
        });
    }
}

