// ThingSpeak configuration
const CHANNEL_ID = '3074276';
const API_KEY = '3HDWQQTF7799XGAX';
const BASE_URL = 'https://api.thingspeak.com/channels/' + CHANNEL_ID + '/feeds.json';

// Theme management
function toggleTheme() {
    const body = document.body;
    const currentTheme = body.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    body.setAttribute('data-theme', newTheme);
    document.querySelector('.theme-toggle').textContent = 
        newTheme === 'light' ? '🌙 Dark Mode' : '☀️ Light Mode';
        
    // Update chart colors for theme
    updateChartColors();
}

// Chart color schemes
const chartColors = {
    light: {
        grid: 'rgba(226, 232, 240, 0.8)',
        text: '#2d3748',
        background: 'rgba(255, 255, 255, 0.8)'
    },
    dark: {
        grid: 'rgba(74, 85, 104, 0.8)',
        text: '#f7fafc',
        background: 'rgba(45, 55, 72, 0.8)'
    }
};

// Chart configurations
function getChartOptions(color) {
    const theme = document.body.getAttribute('data-theme');
    const colors = chartColors[theme];
    
    return {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false }
        },
        scales: {
            y: {
                beginAtZero: true,
                ticks: { color: colors.text, font: { size: 12 } },
                grid: { color: colors.grid }
            },
            x: {
                ticks: { 
                    color: colors.text, 
                    font: { size: 11 },
                    maxTicksLimit: 8 
                },
                grid: { color: colors.grid }
            }
        },
        elements: {
            line: { tension: 0.4, borderWidth: 3 },
            point: { radius: 4, hoverRadius: 6 }
        }
    };
}

// Initialize charts
let tempChart, humidityChart, voltageChart, currentChart;
let previousData = {};

function initializeCharts() {
    const ctx1 = document.getElementById('tempChart').getContext('2d');
    const ctx2 = document.getElementById('humidityChart').getContext('2d');
    const ctx3 = document.getElementById('voltageChart').getContext('2d');
    const ctx4 = document.getElementById('currentChart').getContext('2d');

    tempChart = new Chart(ctx1, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                data: [],
                borderColor: '#4299e1',
                backgroundColor: 'rgba(66, 153, 225, 0.1)',
                fill: true
            }]
        },
        options: getChartOptions('#4299e1')
    });

    humidityChart = new Chart(ctx2, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                data: [],
                borderColor: '#9f7aea',
                backgroundColor: 'rgba(159, 122, 234, 0.1)',
                fill: true
            }]
        },
        options: getChartOptions('#9f7aea')
    });

    voltageChart = new Chart(ctx3, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                data: [],
                borderColor: '#48bb78',
                backgroundColor: 'rgba(72, 187, 120, 0.1)',
                fill: true
            }]
        },
        options: getChartOptions('#48bb78')
    });

    currentChart = new Chart(ctx4, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                data: [],
                borderColor: '#ed8936',
                backgroundColor: 'rgba(237, 137, 54, 0.1)',
                fill: true
            }]
        },
        options: getChartOptions('#ed8936')
    });
}

function updateChartColors() {
    [tempChart, humidityChart, voltageChart, currentChart].forEach(chart => {
        if (chart) {
            const theme = document.body.getAttribute('data-theme');
            const colors = chartColors[theme];
            
            chart.options.scales.y.ticks.color = colors.text;
            chart.options.scales.x.ticks.color = colors.text;
            chart.options.scales.y.grid.color = colors.grid;
            chart.options.scales.x.grid.color = colors.grid;
            chart.update();
        }
    });
}

// Data fetching and processing
async function fetchData() {
    try {
        const response = await fetch(`${BASE_URL}?api_key=${API_KEY}&results=20`);
        const data = await response.json();
        
        if (data.feeds && data.feeds.length > 0) {
            updateRealTimeData(data.feeds);
            updateCharts(data.feeds);
            updateAlerts(data.feeds[data.feeds.length - 1]);
            updateLastUpdate();
        }
    } catch (error) {
        console.error('Error fetching data:', error);
        showError();
    }
}

function updateRealTimeData(feeds) {
    const latest = feeds[feeds.length - 1];
    const previous = feeds[feeds.length - 2] || latest;

    // Update values
    document.getElementById('energyConsumed').textContent = parseFloat(latest.field5 || 0).toFixed(2);
    document.getElementById('energyGenerated').textContent = parseFloat(latest.field6 || 0).toFixed(2);
    document.getElementById('batteryLevel').textContent = parseFloat(latest.field7 || 0).toFixed(1);
    document.getElementById('systemEfficiency').textContent = parseFloat(latest.field8 || 0).toFixed(1);

    // Calculate and show trends
    updateTrend('consumed', latest.field5, previous.field5);
    updateTrend('generated', latest.field6, previous.field6);
    updateTrend('battery', latest.field7, previous.field7);
    updateTrend('efficiency', latest.field8, previous.field8);
}

function updateTrend(type, current, previous) {
    const currentVal = parseFloat(current || 0);
    const previousVal = parseFloat(previous || 0);
    const change = currentVal - previousVal;
    const changeElement = document.getElementById(`${type}Change`);
    const trendElement = document.getElementById(`${type}Trend`);
    const iconElement = type === 'battery' ? document.getElementById('batteryIcon') : trendElement.querySelector('span');

    if (changeElement) {
        changeElement.textContent = `${Math.abs(change).toFixed(1)}${type === 'battery' || type === 'efficiency' ? '%' : ''}`;
    }

    if (trendElement) {
        trendElement.className = 'data-trend';
        if (change > 0) {
            trendElement.classList.add('trend-up');
            if (iconElement) iconElement.textContent = '↗';
        } else if (change < 0) {
            trendElement.classList.add('trend-down');
            if (iconElement) iconElement.textContent = '↘';
        } else {
            if (iconElement) iconElement.textContent = '→';
        }
    }
}

function updateCharts(feeds) {
    const labels = feeds.map(feed => {
        const date = new Date(feed.created_at);
        return date.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    });

    // Temperature Chart
    tempChart.data.labels = labels;
    tempChart.data.datasets[0].data = feeds.map(feed => parseFloat(feed.field1 || 0));
    tempChart.update('none');

    // Humidity Chart
    humidityChart.data.labels = labels;
    humidityChart.data.datasets[0].data = feeds.map(feed => parseFloat(feed.field2 || 0));
    humidityChart.update('none');

    // Voltage Chart
    voltageChart.data.labels = labels;
    voltageChart.data.datasets[0].data = feeds.map(feed => parseFloat(feed.field3 || 0));
    voltageChart.update('none');

    // Current Chart
    currentChart.data.labels = labels;
    currentChart.data.datasets[0].data = feeds.map(feed => parseFloat(feed.field4 || 0));
    currentChart.update('none');
}

function updateAlerts(latestFeed) {
    const alertsContainer = document.getElementById('alertsContainer');
    let alerts = [];

    const temperature = parseFloat(latestFeed.field1 || 0);
    const humidity = parseFloat(latestFeed.field2 || 0);
    const voltage = parseFloat(latestFeed.field3 || 0);
    const current = parseFloat(latestFeed.field4 || 0);
    const batteryLevel = parseFloat(latestFeed.field7 || 0);
    const efficiency = parseFloat(latestFeed.field8 || 0);

    // Temperature alerts
    if (temperature > 35) {
        alerts.push({
            type: 'critical',
            icon: '🌡️',
            message: `High Temperature: ${temperature}°C - System may overheat`
        });
    } else if (temperature < 0) {
        alerts.push({
            type: 'warning',
            icon: '❄️',
            message: `Low Temperature: ${temperature}°C - Performance may be affected`
        });
    }

    // Battery alerts
    if (batteryLevel < 20) {
        alerts.push({
            type: 'critical',
            icon: '🔋',
            message: `Critical Battery: ${batteryLevel}% - Immediate charging required`
        });
    } else if (batteryLevel < 40) {
        alerts.push({
            type: 'warning',
            icon: '🔋',
            message: `Low Battery: ${batteryLevel}% - Consider charging soon`
        });
    }

    // Efficiency alerts
    if (efficiency < 70) {
        alerts.push({
            type: 'warning',
            icon: '⚡',
            message: `Low Efficiency: ${efficiency}% - System maintenance recommended`
        });
    }

    // Voltage alerts
    if (voltage < 11 || voltage > 14) {
        alerts.push({
            type: 'critical',
            icon: '⚠️',
            message: `Voltage Anomaly: ${voltage}V - Check electrical connections`
        });
    }

    if (alerts.length === 0) {
        alerts.push({
            type: 'normal',
            icon: '✅',
            message: 'All systems operating within normal parameters'
        });
    }

    alertsContainer.innerHTML = alerts.map(alert => `
        <div class="alert ${alert.type}">
            <span class="alert-icon">${alert.icon}</span>
            <span>${alert.message}</span>
        </div>
    `).join('');
}

function updateLastUpdate() {
    document.getElementById('lastUpdate').textContent = new Date().toLocaleString();
}

function showError() {
    document.getElementById('alertsContainer').innerHTML = `
        <div class="alert critical">
            <span class="alert-icon">❌</span>
            <span>Connection Error - Unable to fetch data from ThingSpeak</span>
        </div>
    `;
}

// Export functions
function exportThingSpeakChart(fieldNumber, fieldName) {
    const exportUrl = `https://thingspeak.com/channels/${CHANNEL_ID}/charts/${fieldNumber}?bgcolor=%23ffffff&color=%234299e1&dynamic=true&results=100&type=line&update=15`;
    window.open(exportUrl, '_blank');
}

function exportAllData() {
    // Export CSV data
    fetch(`${BASE_URL}?api_key=${API_KEY}&results=100`)
        .then(response => response.json())
        .then(data => {
            if (data.feeds) {
                downloadCSV(data.feeds);
            }
        })
        .catch(error => {
            console.error('Export error:', error);
            alert('Failed to export data. Please try again.');
        });
}

function downloadCSV(feeds) {
    const headers = ['Timestamp', 'Temperature', 'Humidity', 'Voltage', 'Current', 'Energy Consumed', 'Energy Generated', 'Battery %', 'System Efficiency'];
    const csvContent = [
        headers.join(','),
        ...feeds.map(feed => [
            new Date(feed.created_at).toISOString(),
            feed.field1 || '',
            feed.field2 || '',
            feed.field3 || '',
            feed.field4 || '',
            feed.field5 || '',
            feed.field6 || '',
            feed.field7 || '',
            feed.field8 || ''
        ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GRIDNOVO_data_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
}
function setLanguage() {
    const map = {
        en: "English",
        hi: "Hindi",
        bn: "Bengali",
        ta: "Tamil",
        te: "Telugu",
        or: "Odia"
    };
    const langCode = document.getElementById('languageSelect').value;
    alert(`Language set to: ${map[langCode]}`);
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    initializeCharts();
    fetchData();
    setInterval(fetchData, 30000); // Update every 30 seconds
});
const yesterday = { temp: 28, hum: 60, air: 35 };
      const today     = { temp: 30, hum: 55, air: 32 };
      const tomorrow  = { temp: 31, hum: 50, air: 30 };

      function updateWeather() {
        document.getElementById('yTemp').textContent = `${yesterday.temp} °C`;
        document.getElementById('yHum').textContent  = `${yesterday.hum} %`;
        document.getElementById('yAir').textContent  = `${yesterday.air} μg/m³`;

        document.getElementById('tTemp').textContent = `${today.temp} °C`;
        document.getElementById('tHum').textContent  = `${today.hum} %`;
        document.getElementById('tAir').textContent  = `${today.air} μg/m³`;

        document.getElementById('tmTemp').textContent = `${tomorrow.temp} °C`;
        document.getElementById('tmHum').textContent  = `${tomorrow.hum} %`;
        document.getElementById('tmAir').textContent  = `${tomorrow.air} μg/m³`;
      }

      updateWeather();

const translations = {
  en: {
    title: "GRIDNOVO",
    subtitle: "Renewable Energy Monitoring System",
    realtimeTitle: "Real-Time System Status",
    chartsTitle: "Environmental & Electrical Parameters",
    alertsTitle: "System Alerts",
    weatherTitle: "Weather Status",
    languageTitle: "Choose a Language"
  },
  hi: { // Hindi
    title: "ग्रिडनोवो",
    subtitle: "नवीकरणीय ऊर्जा निगरानी प्रणाली",
    realtimeTitle: "रीयल-टाइम सिस्टम स्थिति",
    chartsTitle: "पर्यावरण एवं विद्युत मापदंड",
    alertsTitle: "सिस्टम अलर्ट",
    weatherTitle: "मौसम स्थिति",
    languageTitle: "भाषा चुनें"
  },
  bn: { // Bengali
    title: "গ্রিডনোভো",
    subtitle: "নবায়নযোগ্য শক্তি পর্যবেক্ষণ সিস্টেম",
    realtimeTitle: "রিয়েল-টাইম সিস্টেম স্ট্যাটাস",
    chartsTitle: "পরিবেশ ও বৈদ্যুতিক পরামিতি",
    alertsTitle: "সিস্টেম অ্যালার্ট",
    weatherTitle: "আবহাওয়া অবস্থা",
    languageTitle: "ভাষা নির্বাচন করুন"
  },
  ta: { // Tamil
    title: "கிரிட்னோவோ",
    subtitle: "புதுப்பிக்கத்தக்க ஆற்றல் கண்காணிப்பு அமைப்பு",
    realtimeTitle: "நேரடி அமைப்பு நிலை",
    chartsTitle: "சுற்றுச்சூழல் & மின்சார அளவுருக்கள்",
    alertsTitle: "கணினி எச்சரிக்கைகள்",
    weatherTitle: "வானிலை நிலை",
    languageTitle: "மொழியைத் தேர்ந்தெடுக்கவும்"
  },
  te: { // Telugu
    title: "గ్రిడ్‌నోవో",
    subtitle: "పునరుత్పాదక శక్తి పర్యవేక్షణ వ్యవస్థ",
    realtimeTitle: "రియల్-టైమ్ సిస్టమ్ స్థితి",
    chartsTitle: "పర్యావరణ & ఎలక్ట్రికల్ పరామితులు",
    alertsTitle: "సిస్టమ్ హెచ్చరికలు",
    weatherTitle: "వాతావరణ స్థితి",
    languageTitle: "భాషను ఎంచుకోండి"
  },
  or: { // Odia
    title: "ଗ୍ରିଡ୍ନୋଭୋ",
    subtitle: "ନବୀକରଣଯୋଗ୍ୟ ଉର୍ଜା ନୀରୀକ୍ଷଣ ପ୍ରଣାଳୀ",
    realtimeTitle: "ତୁରନ୍ତ ସିଷ୍ଟମ୍ ସ୍ଥିତି",
    chartsTitle: "ପରିବେଶିକ ଓ ବିଦ୍ୟୁତ ପାରାମିଟର",
    alertsTitle: "ସିଷ୍ଟମ୍ ସତର୍କତା",
    weatherTitle: "ଆବହାବାଣୀ ସ୍ଥିତି",
    languageTitle: "ଭାଷା ଚୟନ କରନ୍ତୁ"
  }
};

// main function to switch language
function setLanguage() {
  const langCode = document.getElementById('languageSelect').value;
  const dict = translations[langCode] || translations.en;

  // loop through keys and update matching element IDs
  Object.keys(dict).forEach(key => {
    const el = document.getElementById(key);
    if (el) el.firstChild.nodeValue = dict[key]; // update only text, keep nested spans/icons
  });
}

// auto-update when dropdown changes
document.getElementById('languageSelect').addEventListener('change', setLanguage);

