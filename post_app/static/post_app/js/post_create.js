// Дістаємо CSRF-токен з meta-тега, щоб Django прийняв POST-запит через fetch.
export function getCSRFToken() {
    return document.querySelector('meta[name="csrf-token"]').getAttribute("content");
}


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










let currentPage = 2;
let isLoading = false;

const loaderLine = document.getElementById('postLoaderLine');

const observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && !isLoading) {
        isLoading = true;
        fetch(`?page=${currentPage}`, {
            headers: { 'X-Requested-With': 'XMLHttpRequest1', 'X-CSRFToken': getCSRFToken() }
        })
        .then(r => r.json())
        .then(data => {
            if (!data.success) {
                observer.disconnect();
                return;
            }
            loaderLine.insertAdjacentHTML('beforebegin', data.html);
            currentPage++;
            isLoading = false;
        })
    }
}, { threshold: 1.0 });

if (loaderLine) observer.observe(loaderLine);







document.addEventListener('DOMContentLoaded', function() {
    const lightbox = document.getElementById('image-lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const closeBtn = document.querySelector('.lightbox-close');
    const images = document.querySelectorAll('.clickable-image');

    if (!lightbox || !lightboxImg) return; 

    
    images.forEach(img => {
        img.addEventListener('click', function() {
            lightbox.style.display = 'block';
            lightboxImg.src = this.src; 
        });
    });

    
    if (closeBtn) {
        closeBtn.addEventListener('click', function() {
            lightbox.style.display = 'none';
        });
    }

    
    lightbox.addEventListener('click', function(e) {
        if (e.target !== lightboxImg) {
            lightbox.style.display = 'none';
        }
    });

   
    document.addEventListener('keydown', function(e) {
        if (e.key === "Escape" && lightbox.style.display === "block") {
            lightbox.style.display = 'none';
        }
    });
});