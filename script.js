// ========== ОСНОВНОЙ ОБЪЕКТ ПРИЛОЖЕНИЯ ==========
const BankApp = {
    // Данные приложения
    currentUser: null,
    users: JSON.parse(localStorage.getItem('fat_bank_users')) || [],
    loans: JSON.parse(localStorage.getItem('fat_bank_loans')) || [],
    transfers: JSON.parse(localStorage.getItem('fat_bank_transfers')) || [],
    supportRequests: JSON.parse(localStorage.getItem('fat_bank_support')) || [],
    adminLogs: JSON.parse(localStorage.getItem('fat_bank_admin_logs')) || [],
    deferredPrompt: null,

    // Инициализация
    init() {
        console.log('🚀 Фат Банк инициализация...');
        
        this.loadData();
        this.setupEventListeners();
        this.initPWA();
        
        // Проверка активного пользователя
        const activeUser = localStorage.getItem('fat_bank_active_user');
        if (activeUser) {
            try {
                this.currentUser = JSON.parse(activeUser);
                this.showBankApp();
            } catch (e) {
                console.error('Ошибка загрузки пользователя:', e);
                localStorage.removeItem('fat_bank_active_user');
            }
        }
        
        // Создание администратора по умолчанию
        this.createDefaultAdmin();
        
        // Обновление отображения
        this.updateUI();
    },

    // Загрузка данных
    loadData() {
        console.log('📂 Загрузка данных...');
        
        try {
            const savedUsers = localStorage.getItem('fat_bank_users');
            if (savedUsers) this.users = JSON.parse(savedUsers);
            
            const savedLoans = localStorage.getItem('fat_bank_loans');
            if (savedLoans) this.loans = JSON.parse(savedLoans);
            
            const savedTransfers = localStorage.getItem('fat_bank_transfers');
            if (savedTransfers) this.transfers = JSON.parse(savedTransfers);
            
            const savedSupport = localStorage.getItem('fat_bank_support');
            if (savedSupport) this.supportRequests = JSON.parse(savedSupport);
            
            const savedLogs = localStorage.getItem('fat_bank_admin_logs');
            if (savedLogs) this.adminLogs = JSON.parse(savedLogs);
        } catch (e) {
            console.error('Ошибка загрузки данных:', e);
            this.resetData();
        }
    },

    // Создание администратора по умолчанию
    createDefaultAdmin() {
        const adminExists = this.users.find(u => u.email === 'admin@fatbank.com');
        
        if (!adminExists) {
            const adminUser = {
                id: this.generateId(),
                name: 'Адмін',
                email: 'admin@fatbank.com',
                password: 'admin123',
                balance: 1000000,
                totalEarned: 1000000,
                clicks: 0,
                isAdmin: true,
                cardNumber: this.generateCardNumber(),
                isCardBlocked: false,
                joinDate: new Date().toISOString(),
                lastLogin: null
            };
            
            this.users.push(adminUser);
            this.saveUsers();
            console.log('👑 Администратор создан');
        }
    },

    // Генерация ID
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
    },

    // Генерация номера карты
    generateCardNumber() {
        let card = '';
        for (let i = 0; i < 16; i++) {
            card += Math.floor(Math.random() * 10);
            if ((i + 1) % 4 === 0 && i !== 15) card += ' ';
        }
        return card;
    },

    // Сохранение данных
    saveUsers() {
        localStorage.setItem('fat_bank_users', JSON.stringify(this.users));
    },

    saveLoans() {
        localStorage.setItem('fat_bank_loans', JSON.stringify(this.loans));
    },

    saveTransfers() {
        localStorage.setItem('fat_bank_transfers', JSON.stringify(this.transfers));
    },

    saveSupport() {
        localStorage.setItem('fat_bank_support', JSON.stringify(this.supportRequests));
    },

    saveAdminLogs() {
        localStorage.setItem('fat_bank_admin_logs', JSON.stringify(this.adminLogs));
    },

    // Показать банковское приложение
    showBankApp() {
        document.getElementById('authScreen').style.display = 'none';
        document.getElementById('bankApp').style.display = 'block';
        
        // Показать админ-панель если пользователь админ
        if (this.currentUser && this.currentUser.isAdmin) {
            document.getElementById('adminNavItem').style.display = 'flex';
        }
        
        this.updateUserInfo();
        this.showScreen('dashboard');
    },

    // Показать экран аутентификации
    showAuthScreen() {
        document.getElementById('authScreen').style.display = 'block';
        document.getElementById('bankApp').style.display = 'none';
    },

    // Обновление информации пользователя
    updateUserInfo() {
        if (!this.currentUser) return;
        
        // Обновление отображения информации
        document.getElementById('userName').textContent = this.currentUser.name;
        document.getElementById('userNameDisplay').textContent = this.currentUser.name;
        document.getElementById('currentBalance').textContent = this.currentUser.balance.toLocaleString('uk-UA');
        document.getElementById('dashboardBalance').textContent = this.currentUser.balance.toLocaleString('uk-UA') + ' ₴';
        document.getElementById('clickerBalance').textContent = this.currentUser.balance.toLocaleString('uk-UA') + ' ₴';
        document.getElementById('clickCount').textContent = this.currentUser.clicks || 0;
        document.getElementById('clickerClicks').textContent = this.currentUser.clicks || 0;
        
        // Обновление номера карты
        if (!this.currentUser.cardNumber) {
            this.currentUser.cardNumber = this.generateCardNumber();
            this.updateUserInStorage();
        }
        
        document.getElementById('userCardNumber').textContent = this.currentUser.cardNumber;
        document.getElementById('cardHolderName').textContent = this.currentUser.name.toUpperCase();
        
        // Генерация срока действия карты
        if (!this.currentUser.cardExpiry) {
            const now = new Date();
            const month = (now.getMonth() + 1).toString().padStart(2, '0');
            const year = (now.getFullYear() + 3).toString().slice(2);
            this.currentUser.cardExpiry = `${month}/${year}`;
            this.updateUserInStorage();
        }
        
        document.getElementById('cardExpiry').textContent = this.currentUser.cardExpiry;
        
        // Статистика
        const userLoans = this.loans.filter(loan => loan.userId === this.currentUser.id && !loan.paid);
        document.getElementById('activeLoansCount').textContent = userLoans.length;
        
        const totalEarned = this.currentUser.totalEarned || this.currentUser.balance;
        document.getElementById('totalIncome').textContent = totalEarned.toLocaleString('uk-UA') + ' ₴';
        
        // Обновление списка кредитов
        this.updateLoansList();
        
        // Обновление истории переводов
        this.updateTransferHistory();
    },

    // Показать экран
    showScreen(screenName) {
        // Скрыть все экраны
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        
        // Убрать активный класс у всех пунктов меню
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // Показать нужный экран
        const screenElement = document.getElementById(screenName + 'Screen');
        if (screenElement) {
            screenElement.classList.add('active');
        }
        
        // Активировать пункт меню
        const navItem = document.querySelector(`.nav-item[data-screen="${screenName}"]`);
        if (navItem) {
            navItem.classList.add('active');
        }
        
        // Обновить админ-панель если нужно
        if (screenName === 'admin' && this.currentUser && this.currentUser.isAdmin) {
            this.updateAdminPanel();
        }
        
        // Обновить диапазон кредита
        if (screenName === 'loans') {
            this.updateLoanRange();
        }
    },

    // Обновление UI
    updateUI() {
        // Обновление счетчика кредитов
        if (this.currentUser) {
            const userLoans = this.loans.filter(loan => loan.userId === this.currentUser.id && !loan.paid);
            document.getElementById('activeLoansCount').textContent = userLoans.length;
        }
    },

    // Показать уведомление
    showNotification(message, type = 'info', duration = 3000) {
        const notification = document.getElementById('notification');
        notification.textContent = message;
        notification.className = `notification ${type}`;
        notification.style.display = 'block';
        
        // Автоматическое скрытие
        setTimeout(() => {
            notification.style.display = 'none';
        }, duration);
        
        // Звук уведомления (опционально)
        if (type === 'success') {
            this.playSound('success');
        } else if (type === 'error') {
            this.playSound('error');
        }
    },

    // Воспроизведение звука
    playSound(type) {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            if (type === 'success') {
                oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime); // C5
            } else if (type === 'error') {
                oscillator.frequency.setValueAtTime(349.23, audioContext.currentTime); // F4
            }
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (e) {
            console.log('Аудио не поддерживается');
        }
    },

    // Регистрация
    async register(name, email, password) {
        // Валидация
        if (!name || !email || !password) {
            this.showNotification('Заповніть всі поля', 'error');
            return false;
        }
        
        if (password.length < 6) {
            this.showNotification('Пароль має бути не менше 6 символів', 'error');
            return false;
        }
        
        if (!this.validateEmail(email)) {
            this.showNotification('Введіть коректний email', 'error');
            return false;
        }
        
        // Проверка существования пользователя
        if (this.users.find(u => u.email === email)) {
            this.showNotification('Користувач з таким email вже існує', 'error');
            return false;
        }
        
        // Создание пользователя
        const newUser = {
            id: this.generateId(),
            name: name.trim(),
            email: email.toLowerCase(),
            password: password,
            balance: 100, // Стартовый баланс
            totalEarned: 100,
            clicks: 0,
            isAdmin: false,
            cardNumber: this.generateCardNumber(),
            isCardBlocked: false,
            joinDate: new Date().toISOString(),
            lastLogin: new Date().toISOString()
        };
        
        this.users.push(newUser);
        this.saveUsers();
        
        // Автоматический вход
        this.currentUser = newUser;
        localStorage.setItem('fat_bank_active_user', JSON.stringify(newUser));
        
        this.showNotification('Реєстрація успішна! Вам нараховано 100 ₴', 'success');
        this.showBankApp();
        
        return true;
    },

    // Вход
    async login(email, password) {
        // Валидация
        if (!email || !password) {
            this.showNotification('Заповніть всі поля', 'error');
            return false;
        }
        
        const user = this.users.find(u => 
            u.email.toLowerCase() === email.toLowerCase() && 
            u.password === password
        );
        
        if (user) {
            // Проверка блокировки карты
            if (user.isCardBlocked) {
                this.showNotification('Ваша картка заблокована. Зверніться до підтримки.', 'error');
                return false;
            }
            
            // Обновление времени последнего входа
            user.lastLogin = new Date().toISOString();
            this.updateUserInStorage(user);
            
            this.currentUser = user;
            localStorage.setItem('fat_bank_active_user', JSON.stringify(user));
            
            this.showNotification(`Вітаємо, ${user.name}!`, 'success');
            this.showBankApp();
            
            return true;
        } else {
            this.showNotification('Невірний email або пароль', 'error');
            return false;
        }
    },

    // Выход
    logout() {
        if (confirm('Ви впевнені, що хочете вийти?')) {
            this.currentUser = null;
            localStorage.removeItem('fat_bank_active_user');
            this.showAuthScreen();
            this.showNotification('Ви вийшли з системи', 'info');
        }
    },

    // Валидация email
    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    // Кликер
    handleClick() {
        if (!this.currentUser) return;
        
        // Добавление денег
        this.currentUser.balance += 1;
        this.currentUser.totalEarned = (this.currentUser.totalEarned || 0) + 1;
        this.currentUser.clicks = (this.currentUser.clicks || 0) + 1;
        
        this.updateUserInStorage();
        this.updateUserInfo();
        
        // Анимация клика
        const clickerBtn = document.getElementById('clickerButton');
        clickerBtn.style.transform = 'scale(0.95)';
        
        // Создание эффекта частиц
        this.createClickEffect();
        
        setTimeout(() => {
            clickerBtn.style.transform = 'scale(1)';
        }, 100);
    },

    // Эффект частиц при клике
    createClickEffect() {
        const clickerBtn = document.getElementById('clickerButton');
        const rect = clickerBtn.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        for (let i = 0; i < 10; i++) {
            const particle = document.createElement('div');
            particle.style.cssText = `
                position: fixed;
                width: 10px;
                height: 10px;
                background: #ff6b00;
                border-radius: 50%;
                pointer-events: none;
                z-index: 1000;
                left: ${centerX}px;
                top: ${centerY}px;
            `;
            
            document.body.appendChild(particle);
            
            // Анимация частицы
            const angle = Math.random() * Math.PI * 2;
            const speed = 2 + Math.random() * 3;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            
            let opacity = 1;
            let size = 10;
            
            const animate = () => {
                opacity -= 0.02;
                size -= 0.1;
                
                particle.style.opacity = opacity;
                particle.style.width = `${size}px`;
                particle.style.height = `${size}px`;
                particle.style.transform = `translate(${vx * 10}px, ${vy * 10}px)`;
                
                if (opacity > 0 && size > 0) {
                    requestAnimationFrame(animate);
                } else {
                    particle.remove();
                }
            };
            
            requestAnimationFrame(animate);
        }
    },

    // Кредиты
    updateLoanRange() {
        const loanAmount = document.getElementById('loanAmount');
        const loanAmountValue = document.getElementById('loanAmountValue');
        const summaryAmount = document.getElementById('summaryAmount');
        const summaryInterest = document.getElementById('summaryInterest');
        const summaryTotal = document.getElementById('summaryTotal');
        const summaryMonthly = document.getElementById('summaryMonthly');
        
        if (!loanAmount || !loanAmountValue) return;
        
        const updateSummary = () => {
            const amount = parseInt(loanAmount.value);
            const term = document.querySelector('.loan-term-btn.active')?.dataset.months || 3;
            const termNum = parseInt(term);
            
            // Расчет процентов
            let interestRate;
            switch (termNum) {
                case 3: interestRate = 0.05; break;
                case 6: interestRate = 0.10; break;
                case 12: interestRate = 0.20; break;
                default: interestRate = 0.05;
            }
            
            const interest = Math.round(amount * interestRate);
            const total = amount + interest;
            const monthly = Math.round(total / termNum);
            
            // Обновление отображения
            loanAmountValue.textContent = amount.toLocaleString('uk-UA');
            summaryAmount.textContent = amount.toLocaleString('uk-UA') + ' ₴';
            summaryInterest.textContent = interest.toLocaleString('uk-UA') + ' ₴';
            summaryTotal.textContent = total.toLocaleString('uk-UA') + ' ₴';
            summaryMonthly.textContent = monthly.toLocaleString('uk-UA') + ' ₴';
        };
        
        // Событие изменения диапазона
        loanAmount.addEventListener('input', updateSummary);
        
        // Событие выбора срока
        document.querySelectorAll('.loan-term-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.loan-term-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                updateSummary();
            });
        });
        
        // Инициализация
        updateSummary();
    },

    // Оформление кредита
    applyLoan() {
        if (!this.currentUser) {
            this.showNotification('Спочатку увійдіть в систему', 'error');
            return;
        }
        
        const amount = parseInt(document.getElementById('loanAmount').value);
        const term = parseInt(document.querySelector('.loan-term-btn.active')?.dataset.months || 3);
        
        // Проверка минимальной суммы
        if (amount < 100) {
            this.showNotification('Мінімальна сума кредиту - 100 ₴', 'error');
            return;
        }
        
        // Проверка максимальной суммы (в зависимости от заработка)
        const maxLoan = this.currentUser.totalEarned >= 1000 ? 10000 : 1000;
        if (amount > maxLoan) {
            this.showNotification(`Максимальна сума кредиту: ${maxLoan.toLocaleString('uk-UA')} ₴. Заробіть більше грошей!`, 'error');
            return;
        }
        
        // Расчет процентов
        let interestRate;
        switch (term) {
            case 3: interestRate = 0.05; break;
            case 6: interestRate = 0.10; break;
            case 12: interestRate = 0.20; break;
            default: interestRate = 0.05;
        }
        
        const interest = Math.round(amount * interestRate);
        const totalAmount = amount + interest;
        const monthlyPayment = Math.round(totalAmount / term);
        
        // Создание кредита
        const loan = {
            id: this.generateId(),
            userId: this.currentUser.id,
            userName: this.currentUser.name,
            amount: amount,
            term: term,
            interestRate: interestRate,
            totalAmount: totalAmount,
            monthlyPayment: monthlyPayment,
            remainingAmount: totalAmount,
            paymentsLeft: term,
            takenDate: new Date().toISOString(),
            paid: false
        };
        
        // Зачисление денег
        this.currentUser.balance += amount;
        
        // Сохранение данных
        this.loans.push(loan);
        this.updateUserInStorage();
        this.saveLoans();
        
        // Обновление интерфейса
        this.updateUserInfo();
        this.updateLoansList();
        
        this.showNotification(`Кредит на суму ${amount.toLocaleString('uk-UA')} ₴ оформлено! Гроші зараховано на баланс.`, 'success');
    },

    // Обновление списка кредитов
    updateLoansList() {
        if (!this.currentUser) return;
        
        const userLoans = this.loans.filter(loan => loan.userId === this.currentUser.id && !loan.paid);
        const loansList = document.getElementById('activeLoansList');
        
        if (userLoans.length === 0) {
            loansList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-file-invoice-dollar"></i>
                    <p>У вас немає активних кредитів</p>
                </div>
            `;
            return;
        }
        
        let html = '';
        userLoans.forEach(loan => {
            const progress = ((loan.term - loan.paymentsLeft) / loan.term) * 100;
            
            html += `
                <div class="loan-item" data-loan-id="${loan.id}">
                    <div class="loan-item-header">
                        <h4>${loan.amount.toLocaleString('uk-UA')} ₴</h4>
                        <span class="loan-status">Активний</span>
                    </div>
                    
                    <div class="loan-progress">
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${progress}%"></div>
                        </div>
                        <div class="progress-text">
                            <span>${loan.paymentsLeft} з ${loan.term} платежів</span>
                            <span>${progress.toFixed(0)}%</span>
                        </div>
                    </div>
                    
                    <div class="loan-details">
                        <div class="detail">
                            <span>Залишилось сплатити:</span>
                            <strong>${loan.remainingAmount.toLocaleString('uk-UA')} ₴</strong>
                        </div>
                        <div class="detail">
                            <span>Щомісячний платіж:</span>
                            <strong>${loan.monthlyPayment.toLocaleString('uk-UA')} ₴</strong>
                        </div>
                    </div>
                    
                    <button class="btn btn-success btn-block pay-loan-btn" data-loan-id="${loan.id}">
                        <i class="fas fa-credit-card"></i> Сплатити місяць
                    </button>
                </div>
            `;
        });
        
        loansList.innerHTML = html;
        
        // Добавление обработчиков для кнопок оплаты
        document.querySelectorAll('.pay-loan-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const loanId = e.target.closest('.pay-loan-btn').dataset.loanId;
                this.payLoan(loanId);
            });
        });
    },

    // Оплата кредита
    payLoan(loanId) {
        const loan = this.loans.find(l => l.id === loanId);
        if (!loan) return;
        
        // Проверка достаточности средств
        if (this.currentUser.balance < loan.monthlyPayment) {
            this.showNotification('Недостатньо коштів для оплати кредиту', 'error');
            return;
        }
        
        // Оплата
        this.currentUser.balance -= loan.monthlyPayment;
        loan.remainingAmount -= loan.monthlyPayment;
        loan.paymentsLeft--;
        
        // Если кредит погашен
        if (loan.paymentsLeft <= 0) {
            loan.paid = true;
            loan.paidDate = new Date().toISOString();
            this.showNotification('🎉 Вітаємо! Ви успішно погасили кредит!', 'success');
        } else {
            this.showNotification(`Оплата кредиту прийнята. Залишилось ${loan.paymentsLeft} платежів`, 'success');
        }
        
        // Сохранение изменений
        this.updateUserInStorage();
        this.saveLoans();
        this.updateUserInfo();
        this.updateLoansList();
    },

    // Перевод денег
    sendTransfer() {
        if (!this.currentUser) {
            this.showNotification('Спочатку увійдіть в систему', 'error');
            return;
        }
        
        const recipientCard = document.getElementById('recipientCard').value.replace(/\s/g, '');
        const amount = parseInt(document.getElementById('transferAmount').value);
        
        // Валидация
        if (!recipientCard || !amount) {
            this.showNotification('Заповніть всі поля', 'error');
            return;
        }
        
        if (amount <= 0) {
            this.showNotification('Сума має бути більше 0', 'error');
            return;
        }
        
        if (this.currentUser.balance < amount) {
            this.showNotification('Недостатньо коштів на балансі', 'error');
            return;
        }
        
        // Поиск получателя
        const recipient = this.users.find(u => 
            u.cardNumber && u.cardNumber.replace(/\s/g, '') === recipientCard
        );
        
        if (!recipient) {
            this.showNotification('Користувача з такою карткою не знайдено', 'error');
            return;
        }
        
        // Проверка блокировки карты получателя
        if (recipient.isCardBlocked) {
            this.showNotification('Картка отримувача заблокована', 'error');
            return;
        }
        
        // Проверка перевода самому себе
        if (recipient.id === this.currentUser.id) {
            this.showNotification('Не можна переказати гроші самому собі', 'error');
            return;
        }
        
        // Выполнение перевода
        this.currentUser.balance -= amount;
        recipient.balance += amount;
        
        // Запись перевода
        const transfer = {
            id: this.generateId(),
            fromUserId: this.currentUser.id,
            fromUserName: this.currentUser.name,
            toUserId: recipient.id,
            toUserName: recipient.name,
            amount: amount,
            date: new Date().toISOString(),
            status: 'completed'
        };
        
        this.transfers.push(transfer);
        this.saveTransfers();
        
        // Сохранение изменений пользователей
        this.updateUserInStorage();
        this.updateUserInStorage(recipient);
        
        // Обновление интерфейса
        this.updateUserInfo();
        this.updateTransferHistory();
        
        this.showNotification(`Переказ на суму ${amount.toLocaleString('uk-UA')} ₴ виконано`, 'success');
        
        // Очистка полей
        document.getElementById('recipientCard').value = '';
        document.getElementById('transferAmount').value = '';
    },

    // Обновление истории переводов
    updateTransferHistory() {
        if (!this.currentUser) return;
        
        const userTransfers = this.transfers.filter(t => 
            t.fromUserId === this.currentUser.id || t.toUserId === this.currentUser.id
        ).sort((a, b) => new Date(b.date) - new Date(a.date));
        
        const history = document.getElementById('transferHistory');
        
        if (userTransfers.length === 0) {
            history.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exchange-alt"></i>
                    <p>У вас ще немає переказів</p>
                </div>
            `;
            return;
        }
        
        let html = '';
        userTransfers.slice(0, 10).forEach(transfer => {
            const isOutgoing = transfer.fromUserId === this.currentUser.id;
            const date = new Date(transfer.date).toLocaleDateString('uk-UA', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            
            html += `
                <div class="transfer-item ${isOutgoing ? 'outgoing' : 'incoming'}">
                    <div class="transfer-icon">
                        <i class="fas fa-${isOutgoing ? 'arrow-up' : 'arrow-down'}"></i>
                    </div>
                    <div class="transfer-info">
                        <div class="transfer-details">
                            <strong>${isOutgoing ? transfer.toUserName : transfer.fromUserName}</strong>
                            <span class="transfer-date">${date}</span>
                        </div>
                        <div class="transfer-amount ${isOutgoing ? 'negative' : 'positive'}">
                            ${isOutgoing ? '-' : '+'}${transfer.amount.toLocaleString('uk-UA')} ₴
                        </div>
                    </div>
                </div>
            `;
        });
        
        history.innerHTML = html;
    },

    // Отправка запроса в поддержку
    sendSupportRequest() {
        if (!this.currentUser) {
            this.showNotification('Спочатку увійдіть в систему', 'error');
            return;
        }
        
        const subject = document.getElementById('supportSubject').value.trim();
        const message = document.getElementById('supportMessage').value.trim();
        
        // Валидация
        if (!subject || !message) {
            this.showNotification('Заповніть всі поля', 'error');
            return;
        }
        
        if (message.length < 10) {
            this.showNotification('Опишіть проблему детальніше (мінімум 10 символів)', 'error');
            return;
        }
        
        // Создание запроса
        const request = {
            id: this.generateId(),
            userId: this.currentUser.id,
            userName: this.currentUser.name,
            userEmail: this.currentUser.email,
            subject: subject,
            message: message,
            date: new Date().toISOString(),
            status: 'new',
            answer: '',
            answeredBy: '',
            answerDate: null
        };
        
        this.supportRequests.push(request);
        this.saveSupport();
        
        this.showNotification('Ваш запит відправлено. Ми відповімо вам протягом 24 годин.', 'success');
        
        // Очистка полей
        document.getElementById('supportSubject').value = '';
        document.getElementById('supportMessage').value = '';
    },

    // Админ-панель
    updateAdminPanel() {
        if (!this.currentUser || !this.currentUser.isAdmin) return;
        
        // Обновление статистики
        this.updateAdminStats();
        
        // Обновление списка пользователей
        this.updateUsersList();
        
        // Обновление запросов в поддержку
        this.updateSupportRequestsList();
        
        // Обновление селекторов пользователей
        this.updateAdminUserSelectors();
    },

    // Обновление статистики админа
    updateAdminStats() {
        document.getElementById('totalUsers').textContent = this.users.filter(u => !u.isAdmin).length;
        document.getElementById('activeUsers').textContent = this.users.filter(u => !u.isAdmin && !u.isCardBlocked).length;
        document.getElementById('blockedUsers').textContent = this.users.filter(u => !u.isAdmin && u.isCardBlocked).length;
        
        const totalMoney = this.users.reduce((sum, user) => sum + user.balance, 0);
        document.getElementById('totalMoney').textContent = totalMoney.toLocaleString('uk-UA') + ' ₴';
        
        // Обновление бейджа с новыми запросами
        const newRequests = this.supportRequests.filter(req => req.status === 'new').length;
        const badge = document.getElementById('supportBadge');
        badge.textContent = newRequests;
        badge.style.display = newRequests > 0 ? 'inline-block' : 'none';
    },

    // Обновление списка пользователей
    updateUsersList() {
        const usersList = document.getElementById('usersList');
        const regularUsers = this.users.filter(u => !u.isAdmin);
        
        if (regularUsers.length === 0) {
            usersList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-users"></i>
                    <p>Користувачів не знайдено</p>
                </div>
            `;
            return;
        }
        
        let html = '';
        regularUsers.forEach(user => {
            html += `
                <div class="user-item" data-user-id="${user.id}">
                    <div class="user-info">
                        <div class="user-avatar">
                            <i class="fas fa-user"></i>
                        </div>
                        <div class="user-details">
                            <h4>${user.name}</h4>
                            <p class="user-email">${user.email}</p>
                            <div class="user-meta">
                                <span class="user-balance">${user.balance.toLocaleString('uk-UA')} ₴</span>
                                <span class="user-clicks">${user.clicks || 0} кліків</span>
                                <span class="user-status ${user.isCardBlocked ? 'blocked' : 'active'}">
                                    <i class="fas fa-${user.isCardBlocked ? 'lock' : 'unlock'}"></i>
                                    ${user.isCardBlocked ? 'Заблокована' : 'Активна'}
                                </span>
                            </div>
                        </div>
                    </div>
                    <div class="user-actions">
                        <button class="btn btn-sm ${user.isCardBlocked ? 'btn-success' : 'btn-warning'} block-user-btn" 
                                data-user-id="${user.id}">
                            <i class="fas fa-${user.isCardBlocked ? 'unlock' : 'lock'}"></i>
                            ${user.isCardBlocked ? 'Розблокувати' : 'Заблокувати'}
                        </button>
                        <button class="btn btn-sm btn-primary view-user-btn" data-user-id="${user.id}">
                            <i class="fas fa-eye"></i>
                        </button>
                    </div>
                </div>
            `;
        });
        
        usersList.innerHTML = html;
        
        // Обработчики для кнопок блокировки
        document.querySelectorAll('.block-user-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const userId = e.target.closest('.block-user-btn').dataset.userId;
                this.toggleCardBlock(userId);
            });
        });
        
        // Поиск пользователей
        const searchInput = document.getElementById('userSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                const searchTerm = e.target.value.toLowerCase();
                const userItems = document.querySelectorAll('.user-item');
                
                userItems.forEach(item => {
                    const text = item.textContent.toLowerCase();
                    item.style.display = text.includes(searchTerm) ? 'flex' : 'none';
                });
            });
        }
    },

    // Блокировка/разблокировка карты
    toggleCardBlock(userId) {
        const user = this.users.find(u => u.id === userId);
        if (!user) return;
        
        const action = user.isCardBlocked ? 'розблокувати' : 'заблокувати';
        
        if (confirm(`Ви впевнені, що хочете ${action} картку користувача ${user.name}?`)) {
            user.isCardBlocked = !user.isCardBlocked;
            this.updateUserInStorage(user);
            this.updateUsersList();
            this.updateAdminStats();
            
            this.showNotification(
                `Картка користувача ${user.name} ${user.isCardBlocked ? 'заблокована' : 'розблокована'}`,
                user.isCardBlocked ? 'warning' : 'success'
            );
            
            // Логирование действия
            this.logAdminAction(
                `${user.isCardBlocked ? 'Блокування' : 'Розблокування'} картки користувача ${user.name}`
            );
        }
    },

    // Обновление запросов в поддержку для админа
    updateSupportRequestsList() {
        const newRequests = this.supportRequests.filter(req => req.status === 'new');
        const list = document.getElementById('supportRequestsList');
        
        if (newRequests.length === 0) {
            list.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-comments"></i>
                    <p>Запитів в підтримку немає</p>
                </div>
            `;
            return;
        }
        
        let html = '';
        newRequests.forEach(request => {
            const date = new Date(request.date).toLocaleDateString('uk-UA', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            
            html += `
                <div class="support-request" data-request-id="${request.id}">
                    <div class="request-header">
                        <div class="request-user">
                            <i class="fas fa-user"></i>
                            <div>
                                <strong>${request.userName}</strong>
                                <small>${request.userEmail}</small>
                            </div>
                        </div>
                        <span class="request-date">${date}</span>
                    </div>
                    
                    <div class="request-body">
                        <h5>${request.subject}</h5>
                        <p>${request.message}</p>
                    </div>
                    
                    <div class="request-actions">
                        <textarea class="answer-textarea" placeholder="Введіть відповідь..." rows="3"></textarea>
                        <button class="btn btn-primary answer-btn" data-request-id="${request.id}">
                            <i class="fas fa-reply"></i> Відповісти
                        </button>
                    </div>
                </div>
            `;
        });
        
        list.innerHTML = html;
        
        // Обработчики для кнопок ответа
        document.querySelectorAll('.answer-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const requestId = e.target.closest('.answer-btn').dataset.requestId;
                const textarea = e.target.closest('.request-actions').querySelector('.answer-textarea');
                const answer = textarea.value.trim();
                
                if (!answer) {
                    this.showNotification('Введіть текст відповіді', 'error');
                    return;
                }
                
                this.answerSupportRequest(requestId, answer);
                textarea.value = '';
            });
        });
    },

    // Ответ на запрос поддержки
    answerSupportRequest(requestId, answer) {
        const request = this.supportRequests.find(req => req.id === requestId);
        if (!request) return;
        
        request.status = 'answered';
        request.answer = answer;
        request.answeredBy = this.currentUser.name;
        request.answerDate = new Date().toISOString();
        
        this.saveSupport();
        this.updateSupportRequestsList();
        this.updateAdminStats();
        
        this.showNotification('Відповідь надіслана користувачу', 'success');
        
        // Логирование действия
        this.logAdminAction(`Відповідь на запит підтримки від ${request.userName}`);
    },

    // Обновление селекторов пользователей
    updateAdminUserSelectors() {
        const selectors = ['moneyUserSelect', 'deductUserSelect', 'cardUserSelect'];
        const regularUsers = this.users.filter(u => !u.isAdmin);
        
        selectors.forEach(selectorId => {
            const select = document.getElementById(selectorId);
            if (!select) return;
            
            let html = '<option value="">Оберіть користувача...</option>';
            
            regularUsers.forEach(user => {
                html += `<option value="${user.id}">${user.name} (${user.balance.toLocaleString('uk-UA')} ₴)</option>`;
            });
            
            select.innerHTML = html;
        });
    },

    // Начисление денег пользователю
    addMoneyToUser() {
        const userId = document.getElementById('moneyUserSelect').value;
        const amount = parseInt(document.getElementById('moneyAmount').value);
        const reason = document.getElementById('moneyReason').value;
        
        if (!userId || !amount || amount <= 0) {
            this.showNotification('Оберіть користувача та введіть суму', 'error');
            return;
        }
        
        const user = this.users.find(u => u.id === userId);
        if (!user) return;
        
        user.balance += amount;
        user.totalEarned = (user.totalEarned || 0) + amount;
        
        this.updateUserInStorage(user);
        this.updateAdminStats();
        this.updateUsersList();
        this.updateAdminUserSelectors();
        
        this.showNotification(
            `Користувачу ${user.name} нараховано ${amount.toLocaleString('uk-UA')} ₴`,
            'success'
        );
        
        // Логирование действия
        this.logAdminAction(
            `Нарахування ${amount.toLocaleString('uk-UA')} ₴ користувачу ${user.name}. Причина: ${reason}`
        );
    },

    // Списание денег с пользователя
    deductMoneyFromUser() {
        const userId = document.getElementById('deductUserSelect').value;
        const amount = parseInt(document.getElementById('deductAmount').value);
        const reason = document.getElementById('deductReason').value;
        
        if (!userId || !amount || amount <= 0) {
            this.showNotification('Оберіть користувача та введіть суму', 'error');
            return;
        }
        
        const user = this.users.find(u => u.id === userId);
        if (!user) return;
        
        if (user.balance < amount) {
            this.showNotification('Недостатньо коштів на рахунку користувача', 'error');
            return;
        }
        
        user.balance -= amount;
        
        this.updateUserInStorage(user);
        this.updateAdminStats();
        this.updateUsersList();
        this.updateAdminUserSelectors();
        
        this.showNotification(
            `З рахунку ${user.name} списано ${amount.toLocaleString('uk-UA')} ₴`,
            'success'
        );
        
        // Логирование действия
        this.logAdminAction(
            `Списання ${amount.toLocaleString('uk-UA')} ₴ з рахунку ${user.name}. Причина: ${reason}`
        );
    },

    // Генерация новой карты
    generateNewCard() {
        const userId = document.getElementById('cardUserSelect').value;
        
        if (!userId) {
            this.showNotification('Оберіть користувача', 'error');
            return;
        }
        
        const user = this.users.find(u => u.id === userId);
        if (!user) return;
        
        const newCardNumber = this.generateCardNumber();
        user.cardNumber = newCardNumber;
        
        // Генерация срока действия
        const now = new Date();
        const month = (now.getMonth() + 1).toString().padStart(2, '0');
        const year = (now.getFullYear() + 3).toString().slice(2);
        user.cardExpiry = `${month}/${year}`;
        
        this.updateUserInStorage(user);
        
        // Обновление отображения в админке
        this.updateUsersList();
        
        this.showNotification(
            `Нова картка згенерована для ${user.name}: ${newCardNumber}`,
            'success'
        );
        
        // Логирование действия
        this.logAdminAction(`Генерація нової картки для користувача ${user.name}`);
    },

    // Логирование действий админа
    logAdminAction(action) {
        const logEntry = {
            id: this.generateId(),
            action: action,
            admin: this.currentUser.name,
            timestamp: new Date().toISOString(),
            date: new Date().toLocaleString('uk-UA')
        };
        
        this.adminLogs.unshift(logEntry);
        
        // Сохранение только последних 100 записей
        if (this.adminLogs.length > 100) {
            this.adminLogs = this.adminLogs.slice(0, 100);
        }
        
        this.saveAdminLogs();
    },

    // Обновление пользователя в хранилище
    updateUserInStorage(user = null) {
        const userToUpdate = user || this.currentUser;
        const index = this.users.findIndex(u => u.id === userToUpdate.id);
        
        if (index !== -1) {
            this.users[index] = userToUpdate;
            this.saveUsers();
            
            // Обновление текущего пользователя в localStorage
            if (!user) {
                localStorage.setItem('fat_bank_active_user', JSON.stringify(userToUpdate));
            }
        }
    },

    // PWA функционал
    initPWA() {
        // Установка PWA
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            
            const installButton = document.getElementById('installButton');
            if (installButton) {
                installButton.classList.add('show');
                
                installButton.addEventListener('click', async () => {
                    if (this.deferredPrompt) {
                        this.deferredPrompt.prompt();
                        const { outcome } = await this.deferredPrompt.userChoice;
                        
                        if (outcome === 'accepted') {
                            this.showNotification('Додаток встановлено!', 'success');
                            installButton.classList.remove('show');
                        }
                        
                        this.deferredPrompt = null;
                    }
                });
            }
        });
        
        // Проверка, установлено ли уже приложение
        if (window.matchMedia('(display-mode: standalone)').matches || 
            window.navigator.standalone === true) {
            const installButton = document.getElementById('installButton');
            if (installButton) {
                installButton.classList.remove('show');
            }
        }
        
        // Создание манифеста
        this.createManifest();
    },

    // Создание манифеста PWA
    createManifest() {
        const manifest = {
            name: "Фат Банк",
            short_name: "Фат Банк",
            description: "Симулятор банківських операцій",
            start_url: ".",
            display: "standalone",
            background_color: "#0047ab",
            theme_color: "#0047ab",
            icons: [
                {
                    src: "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/svgs/solid/university.svg",
                    sizes: "192x192",
                    type: "image/svg+xml"
                },
                {
                    src: "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/svgs/solid/university.svg",
                    sizes: "512x512",
                    type: "image/svg+xml"
                }
            ]
        };
        
        // Создание и добавление манифеста
        const manifestBlob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
        const manifestURL = URL.createObjectURL(manifestBlob);
        
        const link = document.createElement('link');
        link.rel = 'manifest';
        link.href = manifestURL;
        document.head.appendChild(link);
    },

    // Настройка обработчиков событий
    setupEventListeners() {
        console.log('🔧 Настройка обработчиков событий...');
        
        // Аутентификация
        document.getElementById('loginTab')?.addEventListener('click', () => {
            this.switchAuthTab('login');
        });
        
        document.getElementById('registerTab')?.addEventListener('click', () => {
            this.switchAuthTab('register');
        });
        
        document.getElementById('loginForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;
            this.login(email, password);
        });
        
        document.getElementById('registerForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('registerName').value;
            const email = document.getElementById('registerEmail').value;
            const password = document.getElementById('registerPassword').value;
            this.register(name, email, password);
        });
        
        // Выход
        document.getElementById('logoutBtn')?.addEventListener('click', () => {
            this.logout();
        });
        
        // Навигация
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const screen = e.currentTarget.dataset.screen;
                if (screen) {
                    this.showScreen(screen);
                }
            });
        });
        
        // Кликер
        document.getElementById('clickerButton')?.addEventListener('click', () => {
            this.handleClick();
        });
        
        // Кредиты
        document.getElementById('applyLoanBtn')?.addEventListener('click', () => {
            this.applyLoan();
        });
        
        // Переводы
        document.getElementById('sendTransferBtn')?.addEventListener('click', () => {
            this.sendTransfer();
        });
        
        // Поддержка
        document.getElementById('sendSupportBtn')?.addEventListener('click', () => {
            this.sendSupportRequest();
        });
        
        // Админ-панель табы
        document.querySelectorAll('.admin-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabName = e.currentTarget.dataset.adminTab;
                this.showAdminTab(tabName);
            });
        });
        
        // Админ: начисление денег
        document.getElementById('addMoneyBtn')?.addEventListener('click', () => {
            this.addMoneyToUser();
        });
        
        // Админ: списание денег
        document.getElementById('deductMoneyBtn')?.addEventListener('click', () => {
            this.deductMoneyFromUser();
        });
        
        // Админ: генерация карты
        document.getElementById('generateCardBtn')?.addEventListener('click', () => {
            this.generateNewCard();
        });
        
        // Модальные окна
        document.querySelectorAll('.modal-close, #modalCancel').forEach(btn => {
            btn.addEventListener('click', () => {
                this.closeModal();
            });
        });
        
        document.getElementById('modalOverlay')?.addEventListener('click', () => {
            this.closeModal();
        });
        
        // Обработка клавиши Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });
        
        // Инициализация обновления кредитов
        setTimeout(() => {
            if (document.getElementById('loansScreen')) {
                this.updateLoanRange();
            }
        }, 100);
    },

    // Переключение вкладок аутентификации
    switchAuthTab(tabName) {
        document.querySelectorAll('.auth-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        
        document.querySelectorAll('.auth-form').forEach(form => {
            form.classList.remove('active');
        });
        
        document.getElementById(`${tabName}Tab`).classList.add('active');
        document.getElementById(`${tabName}Form`).classList.add('active');
    },

    // Показать вкладку админ-панели
    showAdminTab(tabName) {
        document.querySelectorAll('.admin-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        
        document.querySelectorAll('.admin-section').forEach(section => {
            section.classList.remove('active');
        });
        
        document.querySelector(`.admin-tab[data-admin-tab="${tabName}"]`).classList.add('active');
        document.getElementById(`admin${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`).classList.add('active');
    },

    // Открытие модального окна
    openModal(title, message, type = 'info') {
        const modal = document.getElementById('operationModal');
        const overlay = document.getElementById('modalOverlay');
        
        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalMessage').textContent = message;
        
        modal.classList.add('active');
        overlay.classList.add('active');
    },

    // Закрытие модального окна
    closeModal() {
        const modal = document.getElementById('operationModal');
        const overlay = document.getElementById('modalOverlay');
        
        modal.classList.remove('active');
        overlay.classList.remove('active');
    },

    // Сброс данных (для тестирования)
    resetData() {
        if (confirm('⚠️ Ви впевнені, що хочете скинути всі дані? Ця дія незворотна!')) {
            localStorage.clear();
            location.reload();
        }
    }
};

// Инициализация приложения при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 Документ загружен, запуск приложения...');
    BankApp.init();
});

// Экспорт объекта для глобального доступа (для отладки)
window.BankApp = BankApp;
console.log('✅ Фат Банк готов до роботи!');