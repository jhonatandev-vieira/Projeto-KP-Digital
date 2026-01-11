// digital-gauges.js

let lastPressures = { lowPressure: 0, highPressure: 0 };

async function fetchPressureData() {
    try {
        const response = await fetch('/api/pressures');
        if (!response.ok) throw new Error('Erro na rede');
        const data = await response.json();
        lastPressures = data;
        return data;
    } catch (error) {
        console.error('Erro ao buscar dados:', error);
        return lastPressures;
    }
}

async function updateDisplays() {
    const pressures = await fetchPressureData();

    updateDigitalDisplay('digitalLow', pressures.lowPressure, 200, 100, 150);
    updateDigitalDisplay('digitalHigh', pressures.highPressure, 500, 350, 400);

    const temp = Math.floor(50 + (pressures.highPressure / 500) * 30);
    document.querySelector('.status-card:nth-child(1) .display-value').textContent =
        temp.toString().padStart(2, '0');

    const fanSpeed = Math.floor(60 + (pressures.highPressure / 500) * 40);
    document.querySelector('.status-card:nth-child(2) .display-value').textContent =
        fanSpeed.toString().padStart(2, '0');

    updateSystemStatus(pressures.lowPressure, pressures.highPressure);
    checkAlarms(pressures.lowPressure, pressures.highPressure);
}

function updateDigitalDisplay(displayId, value, max, warningThreshold, dangerThreshold) {
    const display = document.getElementById(displayId);
    if (!display) return;

    const displayValue = display.querySelector('.display-value');
    const bar = display.querySelector('.bar-fill');
    const statusId = displayId === 'digitalLow' ? 'lowPressureStatus' : 'highPressureStatus';
    const alarmId = displayId === 'digitalLow' ? 'lowPressureAlarm' : 'highPressureAlarm';

    displayValue.textContent = Math.round(value).toString().padStart(3, '0');
    const percent = Math.min(100, (value / max) * 100);
    bar.style.width = percent + '%';

    let status = 'Normal';
    let color = 'green';
    if (value >= dangerThreshold) {
        status = 'Perigo';
        color = 'red';
    } else if (value >= warningThreshold) {
        status = 'Atenção';
        color = 'orange';
    }

    document.getElementById(statusId).textContent = status;
    document.getElementById(statusId).style.color = color;
    document.getElementById(alarmId).textContent = (status === 'Perigo') ? '!' : '';
}

function checkAlarms(low, high) {
    const alarmList = document.getElementById('alarmList');
    const counter = document.querySelector('.alarm-counter');
    alarmList.innerHTML = '';
    let alarms = 0;

    if (low >= 150) {
        addAlarm("Pressão baixa em nível crítico!", low);
        alarms++;
    }
    if (high >= 400) {
        addAlarm("Pressão alta em nível crítico!", high);
        alarms++;
    }

    if (alarms === 0) {
        alarmList.innerHTML = '<div class="no-alarms">NENHUM ALARME ATIVO</div>';
    }

    counter.textContent = alarms.toString();
}

function addAlarm(message, value) {
    const alarmList = document.getElementById('alarmList');
    const div = document.createElement('div');
    div.className = 'alarm-item';
    div.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message} (${value.toFixed(1)} PSI)`;
    alarmList.appendChild(div);
}

function updateSystemStatus(low, high) {
    const stateEl = document.getElementById('systemState');
    const indicators = document.querySelectorAll('.indicator-status');

    if (low < 50 || high < 100) {
        stateEl.textContent = 'PARADO';
        indicators.forEach(el => el.classList.remove('on'));
        indicators.forEach(el => el.classList.add('off'));
    } else {
        stateEl.textContent = 'OPERANDO';
        indicators.forEach(el => el.classList.remove('off'));
        indicators.forEach(el => el.classList.add('on'));
    }
}

function updateCurrentTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString();
    document.getElementById('currentTime').textContent = timeString;
}

document.addEventListener('DOMContentLoaded', () => {
    setInterval(updateDisplays, 1000);
    setInterval(updateCurrentTime, 1000);
    updateCurrentTime();
    updateDisplays();

    document.getElementById('alarmResetBtn').addEventListener('click', async () => {
        try {
            const response = await fetch('/api/resetAlarms', { method: 'POST' });
            if (response.ok) {
                document.getElementById('alarmList').innerHTML = '<div class="no-alarms">NENHUM ALARME ATIVO</div>';
                document.querySelector('.alarm-counter').textContent = '0';
            }
        } catch (error) {
            console.error('Erro ao resetar alarmes:', error);
        }
    });
});
