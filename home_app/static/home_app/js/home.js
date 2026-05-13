


const modalOverlay = document.getElementById('first-auth-modal');
const detailsForm = document.getElementById('details-form');


if (localStorage.getItem('firstAuth') === 'true') {
    
    // 2. Показуємо модальне вікно
    modalOverlay.style.display = 'flex';
     localStorage.removeItem('firstAuth');
    // 3. Вішаємо обробник на відправку форми
    
    detailsForm.addEventListener('submit', (event) => {
        event.preventDefault();
        console.log('Form submitted');
        modalOverlay.style.display = 'none';
    })
}