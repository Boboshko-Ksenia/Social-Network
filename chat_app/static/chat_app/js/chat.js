// === CSRF (Подделка межсайтовых запросов) ===
// Функция для получения CSRF-токена из куки браузера. 
// Это необходимо для безопасной отправки POST-запросов на сервер (например, в Django).
function getCSRFToken() {
    return document.cookie.split(';') // Разбиваем строку куки на массив отдельных элементов
        .map(c => c.trim()) // Убираем лишние пробелы по краям каждого элемента
        .find(c => c.startsWith('csrftoken=')) // Ищем куку, которая начинается с 'csrftoken='
        ?.split('=')[1] || '' // Если нашли, берем значение после '=', иначе возвращаем пустую строку
}

// === CHAT ELEMENTS (Элементы DOM для чата) ===
// Кешируем элементы интерфейса в переменные для быстрого доступа,
// чтобы не вызывать document.getElementById каждый раз.
const chatCenterArea = document.getElementById('chat-center-area') // Центральная область приложения
const chatPlaceholder = document.getElementById('chat-placeholder') // Заглушка, когда чат не выбран
const activeChatLayout = document.getElementById('active-chat-layout') // Контейнер активного чата
const chatTitle = document.getElementById('chat-title') // Заголовок (имя собеседника/группы)
const chatStatus = document.getElementById('chat-status') // Статус (Онлайн, Подключение и т.д.)
const chatAvatar = document.getElementById('chat-avatar') // Аватарка в заголовке
const chatMessages = document.getElementById('chat-messages') // Блок, где выводятся сами сообщения
const chatInput = document.getElementById('chat-input') // Поле ввода нового сообщения
const btnSend = document.getElementById('btn-send') // Кнопка отправки

// === WEBSOCKET (Работа с реальным временем) ===
// Глобальные переменные для управления состоянием текущего чата
let chatSocket = null // Текущее вебсокет-соединение
let currentUsername = '' // Имя текущего авторизованного пользователя
let hasMore = true // Флаг, показывающий, есть ли еще старые сообщения на сервере
let isLoadingMore = false // Флаг, предотвращающий множественные запросы при скролле
let firstMsgId = null // ID самого старого (первого) загруженного сообщения для пагинации

// Функция для инициализации WebSocket соединения с конкретным чатом
function connectWebSocket(chatId, username) {
    // Если уже есть открытое соединение, закрываем его перед открытием нового
    if (chatSocket) chatSocket.close()

    // Сброс состояния для нового чата
    hasMore = true
    isLoadingMore = false
    firstMsgId = null
    currentUsername = username
    
    // Обновляем UI: устанавливаем имя, статус и очищаем старые сообщения
    chatTitle.textContent = username
    chatStatus.textContent = 'Підключення...'
    chatMessages.innerHTML = ''

    // Скрываем заглушку и показываем блок активного чата
    chatPlaceholder.style.display = 'none'
    activeChatLayout.style.display = 'flex'
    activeChatLayout.style.flexDirection = 'column'

    // Устанавливаем первую букву имени в качестве аватарки
    chatAvatar.textContent = username.charAt(0).toUpperCase()

    // Создаем новое подключение. window.location.host динамически подставит текущий домен/порт
    chatSocket = new WebSocket(`ws://${window.location.host}/chat/${chatId}/`)

    // Обработчик успешного открытия соединения
    chatSocket.onopen = function() {
        chatStatus.textContent = 'Онлайн'
    }

    // Обработчик входящих сообщений от сервера
    chatSocket.onmessage = function(event) {
        const data = JSON.parse(event.data) // Парсим пришедший JSON

        // 1. Первичное подключение и загрузка истории сообщений
        if (data.type === 'Connection is established') {
            chatStatus.textContent = 'Онлайн'
            currentUsername = data.current_user
            chatMessages.innerHTML = '' // Очищаем контейнер на всякий случай
            
            if (data.history) {
                // Если пришло 20 сообщений (лимит), значит возможно есть еще старые
                hasMore = data.history.length === 20
                // Отрисовываем историю
                data.history.forEach(msg => renderMessage(msg.sender, msg.text, msg.datetime, msg.id, msg.is_read))
                // Запоминаем ID самого первого сообщения для будущей пагинации
                if (data.history.length > 0) firstMsgId = data.history[0].id
            }
            return
        }

        // 2. Подгрузка старых сообщений (пагинация при скролле вверх)
        if (data.type === 'load_more') {
            const scrollHeightBefore = chatMessages.scrollHeight // Запоминаем высоту контейнера до добавления
            hasMore = data.messages.length === 20
            isLoadingMore = false // Снимаем блокировку запросов
            
            // Добавляем старые сообщения в НАЧАЛО списка (prepend)
            data.messages.forEach(msg => prependMessage(msg.sender, msg.text, msg.datetime, msg.id, msg.is_read))
            if (data.messages.length > 0) firstMsgId = data.messages[0].id
            
            // Корректируем скролл: чтобы сообщения не "убежали", сдвигаем скролл
            // на разницу между новой и старой высотой контейнера
            chatMessages.scrollTop = chatMessages.scrollHeight - scrollHeightBefore
            return
        }

        // 3. Отчеты о прочтении сообщений
        if (data.type === 'read_receipt') {
            data.message_ids.forEach(id => {
                // Ищем спан со статусом по data-id и меняем одну галочку на две
                const span = chatMessages.querySelector(`.msg-status[data-id="${id}"]`)
                if (span) span.textContent = '✓✓'
            })
            return
        }

        // 4. Обычное новое входящее/исходящее сообщение
        const msg = data.message
        if (msg) renderMessage(msg.sender, msg.text, msg.datetime, msg.id, msg.is_read)
    }

    // Обработчик закрытия соединения (например, при потере интернета)
    chatSocket.onclose = function() {
        chatStatus.textContent = 'Відключено'
    }

    // Обработчик ошибок соединения
    chatSocket.onerror = function() {
        chatStatus.textContent = 'Помилка з\'єднання'
    }
}

// Обработчик скролла для подгрузки истории (Infinite Scroll)
chatMessages.addEventListener('scroll', function() {
    // Если докрутили до самого верха (scrollTop === 0), есть еще сообщения,
    // мы сейчас их не грузим и сокет открыт:
    if (chatMessages.scrollTop === 0 && hasMore && !isLoadingMore && chatSocket && chatSocket.readyState === WebSocket.OPEN) {
        isLoadingMore = true // Блокируем новые запросы
        // Отправляем запрос на сервер дать сообщения, которые были ДО firstMsgId
        chatSocket.send(JSON.stringify({ type: 'load_more', before_id: firstMsgId }))
    }
})

// Функция отрисовки сообщения в КОНЦЕ списка (для новых сообщений и начальной загрузки)
function renderMessage(sender, text, datetime, msgId, isRead) {
    const isMe = sender === currentUsername // Проверяем, мое ли это сообщение
    // Форматируем время в 'ЧЧ:ММ'
    const time = datetime ? new Date(datetime).toLocaleTimeString('uk-UA', {hour:'2-digit', minute:'2-digit'}) : ''
    // Если сообщение мое, добавляем галочки статуса прочтения
    const checks = isMe ? `<span class="msg-status" data-id="${msgId}">${isRead ? '✓✓' : '✓'}</span>` : ''

    const row = document.createElement('div')
    row.className = `message-row ${isMe ? 'me' : 'other'}` // Разные классы для позиционирования
    if (msgId) row.dataset.msgId = msgId // Сохраняем ID сообщения в DOM-узле
    
    // Формируем HTML сообщения
    row.innerHTML = `
        <div class="message-content">
            ${!isMe ? `<span class="sender-name">${sender}</span>` : ''} <div class="message-bubble ${isMe ? 'my-msg' : 'other-msg'}">
                ${text} <span class="time">${time} ${checks}</span>
            </div>
        </div>`

    chatMessages.appendChild(row) // Добавляем в конец
    chatMessages.scrollTop = chatMessages.scrollHeight // Автоматически скроллим в самый низ
}

// Функция добавления сообщения в НАЧАЛО списка (используется при подгрузке истории)
function prependMessage(sender, text, datetime, msgId, isRead) {
    const isMe = sender === currentUsername
    const time = datetime ? new Date(datetime).toLocaleTimeString('uk-UA', {hour:'2-digit', minute:'2-digit'}) : ''
    const checks = isMe ? `<span class="msg-status" data-id="${msgId}">${isRead ? '✓✓' : '✓'}</span>` : ''

    const row = document.createElement('div')
    row.className = `message-row ${isMe ? 'me' : 'other'}`
    if (msgId) row.dataset.msgId = msgId
    
    row.innerHTML = `
        <div class="message-content">
            ${!isMe ? `<span class="sender-name">${sender}</span>` : ''}
            <div class="message-bubble ${isMe ? 'my-msg' : 'other-msg'}">
                ${text} <span class="time">${time} ${checks}</span>
            </div>
        </div>`

    chatMessages.prepend(row) // Отличие от renderMessage: добавляем элемент в начало контейнера
}

// Отправка нового сообщения на сервер
function sendMessage() {
    const text = chatInput.value.trim() // Убираем пробелы по краям
    // Защита: не отправляем пустые сообщения и проверяем, что сокет открыт
    if (!text || !chatSocket || chatSocket.readyState !== WebSocket.OPEN) return
    
    // Отправляем текст в формате JSON
    chatSocket.send(JSON.stringify({ message: text }))
    chatInput.value = '' // Очищаем поле ввода
}

// Навешиваем слушатели на кнопку и поле ввода (нажатие Enter)
btnSend.addEventListener('click', sendMessage)
chatInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') sendMessage()
})

// === OPEN CHAT WITH FRIEND (Открытие чата с пользователем) ===
// Асинхронная функция для инициализации чата через API
async function openChatWithUser(userId, username) {
    // Делаем POST запрос на бекенд для получения/создания комнаты (chat_id)
    const response = await fetch(`/chat/chat_with/${userId}/`, {
        method: 'POST',
        headers: { 'X-CSRFToken': getCSRFToken() } // Передаем токен для безопасности
    })
    const data = await response.json()
    if (!data.success) return // Выходим, если сервер вернул ошибку
    
    // Подключаемся к сокету полученного chat_id
    connectWebSocket(data.chat_id, data.username || username)
}

// Ищем все кнопки "Начать чат" и навешиваем на них обработчики
document.querySelectorAll('[data-chat-user]').forEach(function(button) {
    button.addEventListener('click', function() {
        // Берем ID и имя пользователя из data-атрибутов (data-chat-user, data-chat-username)
        openChatWithUser(this.dataset.chatUser, this.dataset.chatUsername)
    })
})

// === GROUP MODAL (Модальное окно создания/редактирования группы) ===
// Кешируем элементы модального окна
const overlay = document.getElementById('groupModalOverlay') // Фон модалки
const openBtn = document.getElementById('openCreateGroupModal')
const closeBtn = document.getElementById('closeGroupModal')
const step1 = document.getElementById('groupStep1') // Шаг 1 (например, список участников)
const step2 = document.getElementById('groupStep2') // Шаг 2 (например, название группы)
const modalTitle = document.getElementById('modalTitle') // Заголовок модалки
const groupNameInput = document.getElementById('groupNameInput')
const cancelStep1 = document.getElementById('cancelStep1')
const btnNext = document.getElementById('goToStep2')
const btnBack = document.getElementById('goBackToStep1')
const btnCreate = document.getElementById('createGroupBtn')
const btnAddParticipant = document.getElementById('btnAddParticipant')
const selectedCount = document.getElementById('selectedCount') // Счетчик выбранных людей

let currentMode = 'create' // Флаг режима: 'create' (создание) или 'edit' (редактирование)

// Функция закрытия модального окна и сброса его состояния
const closeModal = () => {
    overlay.style.display = 'none'
    step1.style.display = 'block' // Возвращаем на первый шаг
    step2.style.display = 'none'
    groupNameInput.value = '' // Очищаем поле ввода названия
}

// Функция открытия модалки с настройкой UI под нужный режим
const openModal = (mode) => {
    currentMode = mode
    overlay.style.display = 'flex' // Показываем окно
    
    if (mode === 'create') {
        // Режим создания новой группы: начинаем с Шага 1
        modalTitle.textContent = 'Нова група'
        btnNext.textContent = 'Далі'
        btnCreate.textContent = 'Створити групу'
        btnAddParticipant.style.display = 'none'
        step1.style.display = 'block'
        step2.style.display = 'none'
    } else {
        // Режим редактирования: начинаем сразу с Шага 2 (например, смена названия)
        modalTitle.textContent = 'Редагування групи'
        btnCreate.textContent = 'Зберегти зміни'
        btnAddParticipant.style.display = 'inline-block'
        step1.style.display = 'none'
        step2.style.display = 'block'
    }
}

// Слушатели открытия/закрытия модального окна
openBtn.addEventListener('click', () => openModal('create'))
closeBtn.addEventListener('click', closeModal)

// Логика кнопки "Отмена" на Шаге 1
cancelStep1.addEventListener('click', () => {
    if (currentMode === 'create') {
        closeModal() // Если создавали, просто закрываем
    } else {
        // Если редактировали и решили добавить участника, отмена возвращает на шаг редактирования (Шаг 2)
        step1.style.display = 'none'
        step2.style.display = 'block'
        modalTitle.textContent = 'Редагування групи'
    }
})

// Переход к Шагу 2
btnNext.addEventListener('click', () => {
    step1.style.display = 'none'
    step2.style.display = 'block'
    if (currentMode === 'edit') modalTitle.textContent = 'Редагування групи'
})

// Возврат к Шагу 1
btnBack.addEventListener('click', () => {
    if (currentMode === 'create') {
        step2.style.display = 'none'
        step1.style.display = 'block'
    } else {
        closeModal() // В режиме редактирования кнопка "назад" закрывает модалку
    }
})

// Переход к экрану добавления участника из режима редактирования (переброс на Шаг 1)
btnAddParticipant.addEventListener('click', () => {
    modalTitle.textContent = 'Додати учасника'
    btnNext.textContent = 'Зберегти'
    step2.style.display = 'none'
    step1.style.display = 'block'
})

// Завершение процесса создания/сохранения
btnCreate.addEventListener('click', () => closeModal()) // Пока просто закрывает окно, здесь нужна логика отправки на сервер

// Подсчет количества выбранных пользователей (чекбоксов) на лету
document.querySelectorAll('.user-checkbox').forEach(cb => {
    cb.addEventListener('change', () => {
        // Ищем все отмеченные чекбоксы и обновляем счетчик
        selectedCount.textContent = document.querySelectorAll('.user-checkbox:checked').length
    })
})