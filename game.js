// Game elements
const character = document.getElementById('character');
const obstacle = document.getElementById('obstacle');
const gameArea = document.getElementById('gameArea');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('highScore');
const gameOverScreen = document.getElementById('gameOver');
const startScreen = document.getElementById('startScreen');
const restartBtn = document.getElementById('restartBtn');
const startBtn = document.getElementById('startBtn');
const jumpBtn = document.getElementById('jumpBtn');
const finalScoreElement = document.getElementById('finalScore');

// Game state
let gameRunning = false;
let score = 0;
let highScore = parseInt(localStorage.getItem('highScore')) || 0;
let gameSpeed = 1.5;
let isJumping = false;
let jumpStartTime = 0;
let gameLoop = null;
let scoreInterval = null;
let obstaclePosition = -200;
let characterY = 0; // Позиция персонажа по Y (0 = на земле)
let lastSpeedIncrease = 0; // Последний счет, при котором увеличили скорость

// Initialize
highScoreElement.textContent = highScore;
startScreen.classList.add('active');

// Start game
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

// Jump controls
jumpBtn.addEventListener('click', () => {
    if (gameRunning) {
        jump();
    } else if (startScreen.classList.contains('active')) {
        startGame();
    } else if (gameOverScreen.classList.contains('active')) {
        startGame();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        if (gameRunning) {
            jump();
        } else if (startScreen.classList.contains('active')) {
            startGame();
        } else if (gameOverScreen.classList.contains('active')) {
            startGame();
        }
    }
});

function startGame() {
    // Остановить предыдущую игру если она была
    if (gameLoop) {
        cancelAnimationFrame(gameLoop);
        gameLoop = null;
    }
    if (scoreInterval) {
        clearInterval(scoreInterval);
        scoreInterval = null;
    }
    
    // Сброс состояния
    gameRunning = true;
    score = 0;
    gameSpeed = 1.5;
    isJumping = false;
    jumpStartTime = 0;
    obstaclePosition = -200;
    characterY = 0;
    lastSpeedIncrease = 0;
    
    // Скрыть экраны
    startScreen.classList.remove('active');
    gameOverScreen.classList.remove('active');
    
    // Сброс позиций
    character.classList.remove('jumping');
    character.style.transform = 'translateY(0)';
    obstacle.style.right = '-200px';
    obstaclePosition = -200;
    
    // Обновить счет
    scoreElement.textContent = score;
    
    // Постоянный подсчет очков
    scoreInterval = setInterval(() => {
        if (gameRunning) {
            score += 1;
            scoreElement.textContent = score;
        }
    }, 100);
    
    // Запустить игровой цикл
    gameLoop = requestAnimationFrame(updateGame);
}

function jump() {
    if (!gameRunning || isJumping) return;
    
    isJumping = true;
    jumpStartTime = Date.now();
    character.classList.add('jumping');
}

function updateGame() {
    if (!gameRunning) return;
    
    // Обновление прыжка
    if (isJumping) {
        const jumpDuration = 700;
        const elapsed = Date.now() - jumpStartTime;
        const progress = Math.min(elapsed / jumpDuration, 1);
        
        if (progress < 1) {
            // Параболическая траектория
            const jumpHeight = -180 * Math.sin(progress * Math.PI);
            const rotation = -10 * Math.sin(progress * Math.PI);
            characterY = jumpHeight;
            character.style.transform = `translateY(${jumpHeight}px) rotate(${rotation}deg)`;
        } else {
            // Прыжок завершен
            isJumping = false;
            character.classList.remove('jumping');
            characterY = 0;
            character.style.transform = 'translateY(0)';
        }
    }
    
    // Движение препятствия
    obstaclePosition += gameSpeed;
    obstacle.style.right = obstaclePosition + 'px';
    
    // Если препятствие ушло за экран, вернуть его в начало
    if (obstaclePosition > gameArea.offsetWidth + 50) {
        obstaclePosition = -200;
        obstacle.style.right = '-200px';
        
        // Увеличить скорость каждые 100 очков (только один раз)
        if (score > 0 && score >= lastSpeedIncrease + 100) {
            gameSpeed = Math.min(gameSpeed + 0.2, 4);
            lastSpeedIncrease = Math.floor(score / 100) * 100;
        }
    }
    
    // Проверка коллизии
    if (checkCollision()) {
        gameOver();
        return;
    }
    
    // Продолжить цикл
    gameLoop = requestAnimationFrame(updateGame);
}

function checkCollision() {
    // Получаем позиции элементов
    const charRect = character.getBoundingClientRect();
    const obsRect = obstacle.getBoundingClientRect();
    const gameRect = gameArea.getBoundingClientRect();
    
    // Если препятствие еще не появилось на экране, коллизии нет
    if (obstaclePosition < 0) {
        return false;
    }
    
    // Вычисляем позиции относительно игровой области
    const charLeft = charRect.left - gameRect.left;
    const charRight = charRect.right - gameRect.left;
    const charTop = charRect.top - gameRect.top;
    const charBottom = charRect.bottom - gameRect.top;
    
    const obsLeft = obsRect.left - gameRect.left;
    const obsRight = obsRect.right - gameRect.left;
    const obsTop = obsRect.top - gameRect.top;
    const obsBottom = obsRect.bottom - gameRect.top;
    
    // Проверка пересечения (с небольшим запасом для более мягкой коллизии)
    const margin = 10;
    if (charRight - margin > obsLeft + margin && 
        charLeft + margin < obsRight - margin && 
        charBottom - margin > obsTop + margin && 
        charTop + margin < obsBottom - margin) {
        return true;
    }
    
    return false;
}

function gameOver() {
    gameRunning = false;
    
    // Остановить все анимации и интервалы
    if (gameLoop) {
        cancelAnimationFrame(gameLoop);
        gameLoop = null;
    }
    if (scoreInterval) {
        clearInterval(scoreInterval);
        scoreInterval = null;
    }
    
    // Обновить рекорд
    const currentHighScore = parseInt(localStorage.getItem('highScore')) || 0;
    if (score > currentHighScore) {
        highScore = score;
        localStorage.setItem('highScore', score.toString());
        highScoreElement.textContent = score;
        createCelebration();
    }
    
    // Показать экран окончания игры
    finalScoreElement.textContent = score;
    gameOverScreen.classList.add('active');
}

function createCelebration() {
    for (let i = 0; i < 20; i++) {
        setTimeout(() => {
            const emoji = document.createElement('div');
            emoji.textContent = '🌸';
            emoji.style.position = 'absolute';
            emoji.style.fontSize = '30px';
            emoji.style.left = Math.random() * 100 + '%';
            emoji.style.top = Math.random() * 100 + '%';
            emoji.style.pointerEvents = 'none';
            emoji.style.zIndex = '1000';
            emoji.style.animation = 'float 2s ease-out forwards';
            gameArea.appendChild(emoji);
            
            setTimeout(() => {
                if (emoji.parentNode) {
                    emoji.remove();
                }
            }, 2000);
        }, i * 50);
    }
}

// Анимация бега персонажа (только когда не прыгает)
let runAnimationId = null;
function animateRun() {
    if (gameRunning && !isJumping) {
        const bounce = Math.sin(Date.now() / 200) * 3;
        character.style.transform = `translateY(${bounce}px)`;
    }
    runAnimationId = requestAnimationFrame(animateRun);
}
animateRun();