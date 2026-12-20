// ===== Элементы страницы =====
const cityInput = document.getElementById("cityInput");
const searchForm = document.getElementById("searchForm");
const statusEl = document.getElementById("status");
const resultEl = document.getElementById("result");
const unitBtn = document.getElementById("unitBtn");

const RANDOM_CITIES = ["Париж", "Лондон", "Нью-Йорк", "Сидней", "Дубай", "Рим",
  "Сеул", "Алматы", "Ташкент", "Берлин", "Каир", "Рио-де-Жанейро"];

let weatherData = null;   // последний ответ API №2
let placeName = "";       // название найденного места
let useFahrenheit = false;

// ===== Код погоды -> текст и эмодзи =====
function getWeather(code) {
  if (code === 0) return { text: "Ясно", emoji: "☀️" };
  if (code === 1) return { text: "Почти ясно", emoji: "🌤️" };
  if (code === 2) return { text: "Переменная облачность", emoji: "⛅" };
  if (code === 3) return { text: "Пасмурно", emoji: "☁️" };
  if (code === 45 || code === 48) return { text: "Туман", emoji: "🌫️" };
  if (code >= 51 && code <= 57) return { text: "Морось", emoji: "🌦️" };
  if (code >= 61 && code <= 67) return { text: "Дождь", emoji: "🌧️" };
  if (code >= 71 && code <= 77) return { text: "Снег", emoji: "❄️" };
  if (code >= 80 && code <= 82) return { text: "Ливень", emoji: "🌧️" };
  if (code === 85 || code === 86) return { text: "Снегопад", emoji: "🌨️" };
  if (code >= 95) return { text: "Гроза", emoji: "⛈️" };
  return { text: "Без описания", emoji: "🌡️" };
}

// ===== Температура в °C или °F =====
function deg(celsius) {
  if (useFahrenheit) {
    return Math.round(celsius * 9 / 5 + 32) + "°F";
  }
  return Math.round(celsius) + "°C";
}

// ===== Совет по погоде =====
function getAdvice(temp, code, wind) {
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return "☂️ Бери зонт!";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "🧤 Идёт снег: одевайся теплее и надень перчатки.";
  if (temp <= 0) return "🧥 Очень холодно: тёплая куртка и шапка обязательны.";
  if (temp < 12) return "🧣 Прохладно: надень куртку.";
  if (wind >= 40) return "💨 Сильный ветер: держи шапку крепче.";
  if (temp >= 30) return "💧 Жарко: пей больше воды и держись в тени.";
  return "😎 Погода хорошая: отличный день для прогулки.";
}

// ===== Тема фона под погоду =====
function getTheme(code) {
  if (code === 0 || code === 1) return "t-sunny";
  if (code === 2 || code === 3) return "t-cloudy";
  if (code === 45 || code === 48) return "t-fog";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "t-snow";
  if (code >= 95) return "t-storm";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "t-rain";
  return "t-default";
}

// ===== Сообщения =====
function setStatus(text) {
  statusEl.textContent = text;
  statusEl.classList.remove("error");
}

function showError(text) {
  resultEl.classList.add("hidden");
  statusEl.textContent = "⚠️ " + text;
  statusEl.classList.add("error");
}

// ===== API №1: город -> координаты =====
async function loadByCity(city) {
  city = city.trim();
  if (!city) {
    showError("Введите название города.");
    return;
  }
  setStatus("Ищу город…");
  try {
    const geoUrl = "https://geocoding-api.open-meteo.com/v1/search?name=" +
      encodeURIComponent(city) + "&count=1&language=ru&format=json";
    const geo = await fetch(geoUrl);
    if (!geo.ok) throw new Error("geo");
    const geoJson = await geo.json();
    if (!geoJson.results || geoJson.results.length === 0) {
      showError("Город «" + city + "» не найден. Проверьте название.");
      return;
    }
    const place = geoJson.results[0];
    placeName = place.name + (place.country ? ", " + place.country : "");
    await loadByCoords(place.latitude, place.longitude);
  } catch (e) {
    showError("Не удалось найти город. Проверьте интернет и попробуйте ещё раз.");
  }
}

// ===== API №2: координаты -> погода =====
async function loadByCoords(lat, lon) {
  setStatus("Загружаю погоду…");
  try {
    const weatherUrl = "https://api.open-meteo.com/v1/forecast?latitude=" + lat +
      "&longitude=" + lon +
      "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset" +
      "&timezone=auto&forecast_days=5";
    const res = await fetch(weatherUrl);
    if (!res.ok) throw new Error("weather");
    weatherData = await res.json();
    showAll();
  } catch (e) {
    showError("Не удалось загрузить погоду. Попробуйте позже.");
  }
}

// ===== Показ текущей погоды =====
function showAll() {
  const cur = weatherData.current;
  const daily = weatherData.daily;
  const w = getWeather(cur.weather_code);
  document.body.className = getTheme(cur.weather_code);

  document.getElementById("place").textContent = placeName;
  document.getElementById("icon").textContent = w.emoji;
  document.getElementById("desc").textContent = w.text;
  document.getElementById("temp").textContent = deg(cur.temperature_2m);
  document.getElementById("feels").textContent = deg(cur.apparent_temperature);
  document.getElementById("wind").textContent = Math.round(cur.wind_speed_10m) + " км/ч";
  document.getElementById("humidity").textContent = cur.relative_humidity_2m + "%";
  document.getElementById("sunrise").textContent = daily.sunrise[0].split("T")[1];
  document.getElementById("sunset").textContent = daily.sunset[0].split("T")[1];
  document.getElementById("advice").textContent =
    getAdvice(cur.temperature_2m, cur.weather_code, cur.wind_speed_10m);

  showForecast();
  statusEl.textContent = "";
  resultEl.classList.remove("hidden");
}

// ===== Прогноз на 5 дней =====
function showForecast() {
  const d = weatherData.daily;
  const box = document.getElementById("forecast");
  box.innerHTML = "";
  for (let i = 0; i < d.time.length; i++) {
    const date = new Date(d.time[i] + "T12:00:00");
    const name = i === 0 ? "Сегодня" : date.toLocaleDateString("ru-RU", { weekday: "short" });
    const w = getWeather(d.weather_code[i]);
    const el = document.createElement("div");
    el.className = "day";
    el.innerHTML =
      '<div class="name">' + name + "</div>" +
      '<div class="e">' + w.emoji + "</div>" +
      '<div class="t"><b>' + deg(d.temperature_2m_max[i]) + "</b> / " + deg(d.temperature_2m_min[i]) + "</div>" +
      '<div class="d">' + w.text + "</div>";
    box.appendChild(el);
  }
}

// ===== События =====
searchForm.addEventListener("submit", function (e) {
  e.preventDefault();
  loadByCity(cityInput.value);
});

document.getElementById("quick").addEventListener("click", function (e) {
  const btn = e.target.closest("button");
  if (!btn) return;
  let city;
  if (btn.id === "randomBtn") {
    city = RANDOM_CITIES[Math.floor(Math.random() * RANDOM_CITIES.length)];
  } else {
    city = btn.dataset.city;
  }
  cityInput.value = city;
  loadByCity(city);
});

// Кнопки °C/°F на странице больше нет, поэтому проверяем, что она есть
if (unitBtn) {
  unitBtn.addEventListener("click", function () {
    useFahrenheit = !useFahrenheit;
    unitBtn.textContent = useFahrenheit ? "°F" : "°C";
    if (weatherData) showAll();
  });
}

// Первый показ: Бишкек
loadByCity("Бишкек");
cityInput.value = "Бишкек";