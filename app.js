// Configuração Firebase
const firebaseConfig = {
  apiKey: "AIzaSyC3ia8lWbPX64GlIOK1pd5K2d17glyouww",
  authDomain: "oh-gas-2eafc.firebaseapp.com",
  databaseURL: "https://oh-gas-2eafc-default-rtdb.firebaseio.com",
  projectId: "oh-gas-2eafc",
  storageBucket: "oh-gas-2eafc.appspot.com",
  messagingSenderId: "878633916983",
  appId: "1:878633916983:web:b53f6df497908112647db2"
};

// Inicializa o Firebase
const app = firebase.initializeApp(firebaseConfig);
const database = firebase.database();

// Elementos da DOM
const connectionStatus = document.getElementById('connection-status');
const sensorValue = document.getElementById('sensor-value');
const gasPercentage = document.getElementById('gas-percentage');
const environmentState = document.getElementById('environment-state');
const lastUpdate = document.getElementById('last-update');

// Elementos dos LEDs
const ledVermelho = document.getElementById('led-vermelho');
const ledAmarelo = document.getElementById('led-amarelo');
const ledVerde = document.getElementById('led-verde');
const ledVermelhoText = document.getElementById('led-vermelho-text');
const ledAmareloText = document.getElementById('led-amarelo-text');
const ledVerdeText = document.getElementById('led-verde-text');

// Elementos do indicador
const gaugeNeedle = document.getElementById('gauge-needle');
const activityLog = document.getElementById('activity-log');

// Timestamp da última atualização
let lastUpdateTime = null;

// Função para adicionar entrada no log
function addLogEntry(message, type = 'info') {
  const timestamp = new Date().toLocaleTimeString();
  const logEntry = document.createElement('div');
  logEntry.className = `log-entry ${type}`;
  logEntry.textContent = `[${timestamp}] ${message}`;
  
  activityLog.appendChild(logEntry);
  activityLog.scrollTop = activityLog.scrollHeight;
  
  // Limitar o número de entradas no log
  const entries = activityLog.getElementsByClassName('log-entry');
  if (entries.length > 50) {
    activityLog.removeChild(entries[0]);
  }
}

// Função para atualizar o timestamp
function updateTimestamp() {
  const now = new Date();
  lastUpdate.textContent = now.toLocaleTimeString();
  lastUpdateTime = now;
}

// Função para atualizar o indicador de nível
function updateGauge(percentage) {
  const clampedPercentage = Math.min(Math.max(percentage, 0), 100);
  gaugeNeedle.style.left = `calc(${clampedPercentage}% - 2px)`;
}

// Função para atualizar o estado do ambiente
function updateEnvironmentState(state, percentage) {
  environmentState.textContent = state;
  environmentState.className = 'value';
  
  if (state.includes('Seguro')) {
    environmentState.classList.add('state-safe');
  } else if (state.includes('Normal')) {
    environmentState.classList.add('state-normal');
  } else if (state.includes('Perigoso')) {
    environmentState.classList.add('state-danger');
  }
  
  updateGauge(percentage);
}

// Função para atualizar os LEDs
function updateLEDs(ledData) {
  // Resetar todos os LEDs
  ledVermelho.className = 'led-circle red off';
  ledAmarelo.className = 'led-circle yellow off';
  ledVerde.className = 'led-circle green off';
  
  ledVermelhoText.textContent = 'Desligado';
  ledAmareloText.textContent = 'Desligado';
  ledVerdeText.textContent = 'Desligado';

  // Atualizar LEDs baseado nos dados
  if (ledData.vermelho === 1) {
    ledVermelho.classList.add('on');
    ledVermelhoText.textContent = 'Ligado';
    addLogEntry('🚨 ALERTA: Nível perigoso de gás detectado!', 'error');
  }
  
  if (ledData.amarelo === 1) {
    ledAmarelo.classList.add('on');
    ledAmareloText.textContent = 'Ligado';
    addLogEntry('⚠️ Atenção: Nível normal de gás detectado', 'warning');
  }
  
  if (ledData.verde === 1) {
    ledVerde.classList.add('on');
    ledVerdeText.textContent = 'Ligado';
    addLogEntry('✅ Ambiente seguro: Sem gases detectados', 'success');
  }
}

// Monitorar conexão com o Firebase
const connectedRef = database.ref(".info/connected");
connectedRef.on("value", (snap) => {
  if (snap.val() === true) {
    connectionStatus.className = 'status connected';
    connectionStatus.innerHTML = '<div class="status-indicator"></div><span>Conectado ao banco de dados - Monitoramento ativo</span>';
    addLogEntry('Sistema conectado ao Firebase. Monitoramento iniciado.', 'success');
  } else {
    connectionStatus.className = 'status connecting';
    connectionStatus.innerHTML = '<div class="status-indicator"></div><span>Desconectado do banco de dados - Tentando reconectar...</span>';
    addLogEntry('Conexão perdida com o Firebase. Tentando reconectar...', 'error');
  }
});

// Monitorar dados do sensor de gás
database.ref("sensor_gas").on("value", (snapshot) => {
  const sensorData = snapshot.val();
  
  if (sensorData) {
    // Atualizar dados do sensor
    if (sensorData.valor !== undefined) {
      sensorValue.textContent = sensorData.valor;
      sensorValue.classList.add('fade-in');
      setTimeout(() => sensorValue.classList.remove('fade-in'), 500);
    }
    
    if (sensorData.porcentagem !== undefined) {
      gasPercentage.textContent = sensorData.porcentagem.toFixed(2) + '%';
      gasPercentage.classList.add('fade-in');
      setTimeout(() => gasPercentage.classList.remove('fade-in'), 500);
    }
    
    if (sensorData.estado) {
      updateEnvironmentState(sensorData.estado, sensorData.porcentagem || 0);
    }
    
    updateTimestamp();
    
    // Log de atualização
    if (sensorData.valor !== undefined) {
      addLogEntry(`Dados do sensor atualizados: ${sensorData.valor} (${sensorData.porcentagem?.toFixed(2)}%) - ${sensorData.estado}`);
    }
  }
}, (error) => {
  addLogEntry(`Erro ao ler dados do sensor: ${error}`, 'error');
});

// Monitorar dados dos LEDs
database.ref("led").on("value", (snapshot) => {
  const ledData = snapshot.val();
  
  if (ledData) {
    updateLEDs(ledData);
    updateTimestamp();
  }
}, (error) => {
  addLogEntry(`Erro ao ler dados dos LEDs: ${error}`, 'error');
});

// Monitorar última atualização
database.ref("ultima_atualizacao").on("value", (snapshot) => {
  if (snapshot.exists()) {
    updateTimestamp();
  }
});

// Inicialização do sistema
addLogEntry('Sistema de monitoramento de gás inicializado');
addLogEntry('Conectando ao Firebase...');

// Atualizar timestamp a cada minuto (fallback)
setInterval(() => {
  if (lastUpdateTime) {
    const now = new Date();
    const diff = Math.floor((now - lastUpdateTime) / 1000);
    
    if (diff > 60) {
      lastUpdate.textContent += ' (atualizando...)';
    }
  }
}, 30000);

// Função para testar conexão (para debug)
window.testConnection = function() {
  addLogEntry('Teste de conexão manual executado', 'info');
  database.ref('.info/connected').once('value').then((snap) => {
    addLogEntry(`Status da conexão: ${snap.val() ? 'Conectado' : 'Desconectado'}`, 'success');
  });
};

console.log('Sistema de monitoramento de gás inicializado!');
console.log('Use testConnection() para verificar o status da conexão.');