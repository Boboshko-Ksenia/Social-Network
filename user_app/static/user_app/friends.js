// Friends page JS - Tab switching and AJAX interactions

// Отримати CSRF токен
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

const csrftoken = getCookie('csrftoken');

document.addEventListener('DOMContentLoaded', function() {
    
    const navButtons = document.querySelectorAll('.friends-nav-btn');
    const sections = document.querySelectorAll('.friends-section');
    const viewLinks = document.querySelectorAll('.friends-card-link');
    let currentPage = 1;
    let currentSection = 'home';

    
    navButtons.forEach(button => {
        button.addEventListener('click', function() {
            const section = this.getAttribute('data-section');
            switchSection(section);
            currentPage = 1;
            
            
            if (section !== 'home') {
                loadSectionContent(section, 1);
            }
        });
    });

    // Handle "View All" links
    viewLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const view = this.getAttribute('data-view');
            switchSection(view);
            currentPage = 1;
            loadSectionContent(view, 1);
        });
    });

    function switchSection(sectionName) {
        
        navButtons.forEach(btn => btn.classList.remove('active'));
        
        
        sections.forEach(section => section.classList.remove('active'));
        
       
        const activeButton = document.querySelector(`[data-section="${sectionName}"]`);
        if (activeButton) {
            activeButton.classList.add('active');
        }
        
        
        const activeSection = document.getElementById(`section-${sectionName}`);
        if (activeSection) {
            activeSection.classList.add('active');
        }
        
        currentSection = sectionName;
    }

    
    function loadSectionContent(section, page = 1) {
        const url = `/user/api/friends/section/${section}/?page=${page}&per_page=6`;
        
        fetch(url, {
            method: 'GET',
            headers: {
                'X-CSRFToken': csrftoken,
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                const container = document.getElementById(`${section}-list`);
                if (container) {
                    container.innerHTML = data.html;
                    
                    
                    let paginationHtml = '<div class="pagination">';
                    if (data.has_prev) {
                        paginationHtml += `<a href="#" data-page="${data.current_page - 1}" class="pagination-link">← Попередня</a>`;
                    }
                    paginationHtml += `<span>Сторінка ${data.current_page} з ${data.total_pages}</span>`;
                    if (data.has_next) {
                        paginationHtml += `<a href="#" data-page="${data.current_page + 1}" class="pagination-link">Наступна →</a>`;
                    }
                    paginationHtml += '</div>';
                    container.innerHTML += paginationHtml;
                    
                    
                    const paginationLinks = document.querySelectorAll('.pagination-link');
                    paginationLinks.forEach(link => {
                        link.addEventListener('click', function(e) {
                            e.preventDefault();
                            const page = this.getAttribute('data-page');
                            loadSectionContent(section, page);
                            window.scrollTo(0, 0);
                        });
                    });
                    
                    
                    attachActionHandlers();
                }
            } else {
                console.error('Помилка завантаження:', data.message);
            }
        })
        .catch(error => console.error('Помилка:', error));
    }

    
    function attachActionHandlers() {
        const actionButtons = document.querySelectorAll('[data-action]');
        actionButtons.forEach(button => {
            button.removeEventListener('click', handleAction);
            button.addEventListener('click', handleAction);
        });
    }

    function handleAction(e) {
        e.preventDefault();
        const action = this.getAttribute('data-action');
        const userId = this.getAttribute('data-user-id');
        
        if (!userId) {
            console.error('user_id не знайден');
            return;
        }
        
        
        if (action === 'message') {
            alert('Функціонал чатів розробляється');
            return;
        }
        
        
        const formData = new FormData();
        formData.append('user_id', userId);
        
        const url = `/user/api/friends/action/${action}/`;
        
        fetch(url, {
            method: 'POST',
            headers: {
                'X-CSRFToken': csrftoken,
            },
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                console.log(data.message);
                
                // Оновлюємо UI
                const card = document.querySelector(`[data-user-id="${userId}"]`);
                if (card) {
                    // Видаляємо картку зі списку (анімація)
                    card.style.opacity = '0';
                    setTimeout(() => {
                        card.remove();
                        
                        // Перезавантажуємо список якщо необхідно
                        if (currentSection !== 'home') {
                            loadSectionContent(currentSection, currentPage);
                        }
                    }, 300);
                }
                
                // Для домашної вкладки - перезавантажуємо весь вміст
                if (currentSection === 'home') {
                    location.reload();
                }
            } else {
                alert('Помилка: ' + data.message);
            }
        })
        .catch(error => {
            console.error('Помилка:', error);
            alert('Сталася помилка при виконанні дії');
        });
    }

    // Інітіалізація обробників для початкових кнопок
    attachActionHandlers();
});

