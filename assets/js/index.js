var nasaApiKey = "DEMO_KEY";
var currentApodUrl = "";

var navLinks = document.querySelectorAll(".nav-link");
var sections = document.querySelectorAll(".app-section");
var sidebar = document.getElementById("sidebar");
var sidebarToggle = document.getElementById("sidebar-toggle");

var apodDate = document.getElementById("apod-date");
var apodDateInput = document.getElementById("apod-date-input");
var apodDateSpan = document.querySelector(".date-input-wrapper span");
var loadDateBtn = document.getElementById("load-date-btn");
var todayApodBtn = document.getElementById("today-apod-btn");
var apodLoading = document.getElementById("apod-loading");
var apodImage = document.getElementById("apod-image");
var apodFullResBtn = document.querySelector("#apod-image-container button");
var apodTitle = document.getElementById("apod-title");
var apodDateDetail = document.getElementById("apod-date-detail");
var apodExplanation = document.getElementById("apod-explanation");
var apodCopyright = document.getElementById("apod-copyright");
var apodDateInfo = document.getElementById("apod-date-info");
var apodMediaType = document.getElementById("apod-media-type");

var featuredLaunch = document.getElementById("featured-launch");
var launchesGrid = document.getElementById("launches-grid");
var launchesCount = document.getElementById("launches-count");
var launchesCountMobile = document.getElementById("launches-count-mobile");

var planetsGrid = document.getElementById("planets-grid");
var planetComparisonTbody = document.getElementById("planet-comparison-tbody");

var planetColors = {
  mercury: "#eab308",
  venus: "#f97316",
  earth: "#3b82f6",
  mars: "#ef4444",
  jupiter: "#fb923c",
  saturn: "#facc15",
  uranus: "#06b6d4",
  neptune: "#2563eb"
};

for (var i = 0; i < navLinks.length; i++) {
  navLinks[i].addEventListener("click", function (e) {
    e.preventDefault();
    var targetSection = this.getAttribute("data-section");

    for (var j = 0; j < sections.length; j++) {
      if (sections[j].id === targetSection) {
        sections[j].classList.remove("hidden");
      } else {
        sections[j].classList.add("hidden");
      }
    }

    for (var k = 0; k < navLinks.length; k++) {
      navLinks[k].classList.remove("bg-blue-500/10", "text-blue-400");
      navLinks[k].classList.add("text-slate-300", "hover:bg-slate-800");
    }
    this.classList.remove("text-slate-300", "hover:bg-slate-800");
    this.classList.add("bg-blue-500/10", "text-blue-400");

    sidebar.classList.remove("sidebar-open");

    if (targetSection === "today-in-space") {
      getApod();
    } else if (targetSection === "launches") {
      getLaunches();
    } else if (targetSection === "planets") {
      getPlanets();
    }
  });
}

sidebarToggle.addEventListener("click", function () {
  sidebar.classList.toggle("sidebar-open");
});

apodDateInput.max = new Date().toISOString().split("T")[0];

apodDateInput.addEventListener("change", function () {
  apodDateSpan.textContent = apodDateInput.value;
});

loadDateBtn.addEventListener("click", function () {
  if (apodDateInput.value) {
    getApod(apodDateInput.value);
  }
});

todayApodBtn.addEventListener("click", function () {
  getApod();
});

apodFullResBtn.addEventListener("click", function () {
  var targetUrl = currentApodUrl || apodImage.src;
  if (targetUrl) {
    window.open(targetUrl, "_blank");
  }
});

async function fetchWithTimeout(url, timeoutMs) {
  var controller = new AbortController();
  var timer = setTimeout(function () {
    controller.abort();
  }, timeoutMs);
  try {
    var response = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    return response;
  } catch (error) {
    clearTimeout(timer);
    throw error;
  }
}

function cleanHtmlText(html) {
  if (!html) {
    return "";
  }
  var doc = new DOMParser().parseFromString(html, "text/html");
  var text = (doc.body.textContent || "").trim();
  return text.replace(/^Explanation:\s*/i, "");
}

async function loadEnvKey() {
  try {
    var res = await fetch("./.env");
    if (res.ok) {
      var text = await res.text();
      text = text.replace(/^\uFEFF/, "");
      var lines = text.split(/\r?\n/);
      for (var i = 0; i < lines.length; i++) {
        if (lines[i].indexOf("NASA_API_KEY=") === 0) {
          var val = lines[i].replace("NASA_API_KEY=", "").trim().replace(/^["']|["']$/g, "");
          if (val) {
            nasaApiKey = val;
          }
        }
      }
    }
  } catch (error) {
    console.log(error);
  }
}

async function getApod(date) {
  apodLoading.classList.remove("hidden");
  apodImage.classList.add("hidden");

  var data = null;

  try {
    var nasaUrl = date
      ? "https://science.nasa.gov/wp-json/wp/v2/apod-basic/" + date.slice(2).replace(/-/g, "")
      : "https://science.nasa.gov/wp-json/wp/v2/apod-basic?per_page=1";
    var nasaRes = await fetchWithTimeout(nasaUrl, 6000);
    if (nasaRes.ok) {
      var raw = await nasaRes.json();
      var item = Array.isArray(raw) ? raw[0] : raw;
      if (item && item.title) {
        data = {
          title: item.title,
          date: item.date,
          url: item.hdurl || item.url,
          hdurl: item.hdurl || item.url,
          explanation: cleanHtmlText(item.explanation),
          copyright: cleanHtmlText(item.copyright || item.credit),
          media_type: item.media_type || "image"
        };
      }
    }
  } catch (error) {
    console.log(error);
  }

  if (!data) {
    try {
      if (nasaApiKey === "DEMO_KEY") {
        await loadEnvKey();
      }
      var url = "https://api.nasa.gov/planetary/apod?api_key=" + nasaApiKey;
      if (date) {
        url += "&date=" + date;
      }

      var response = await fetchWithTimeout(url, 5000);
      if (!response.ok) {
        throw new Error("API error: " + response.status);
      }
      data = await response.json();
    } catch (error) {
      console.log(error);
    }
  }

  apodImage.onerror = function () {
    this.onerror = null;
    this.src = "./assets/images/placeholder.webp";
  };

  if (data) {
    apodImage.src = data.url || "./assets/images/placeholder.webp";
    apodImage.alt = data.title;
    currentApodUrl = data.hdurl || data.url || apodImage.src;

    apodTitle.textContent = data.title;
    apodDate.textContent = "Astronomy Picture of the Day - " + data.date;
    apodDateDetail.innerHTML = '<i class="far fa-calendar mr-2"></i>' + data.date;
    apodExplanation.textContent = data.explanation;
    apodCopyright.textContent = data.copyright ? "© " + data.copyright : "";
    apodDateInfo.textContent = data.date;
    apodMediaType.textContent = data.media_type;

    apodDateInput.value = data.date;
    apodDateSpan.textContent = data.date;
  }

  if (!currentApodUrl) {
    currentApodUrl = apodImage.src;
  }

  apodLoading.classList.add("hidden");
  apodImage.classList.remove("hidden");
}

async function getLaunches() {
  launchesGrid.innerHTML = '<div class="col-span-full text-center py-12"><i class="fas fa-spinner fa-spin text-4xl text-blue-400 mb-4"></i><p class="text-slate-400">Loading launches...</p></div>';

  try {
    var response = await fetch("https://lldev.thespacedevs.com/2.3.0/launches/upcoming/?limit=10");
    if (!response.ok) {
      throw new Error("API error: " + response.status);
    }
    var data = await response.json();
    var launches = data.results;

    launchesCount.textContent = launches.length + " Launches";
    launchesCountMobile.textContent = launches.length;

    displayFeaturedLaunch(launches[0]);
    displayLaunchesGrid(launches);
  } catch (error) {
    console.log(error);
    launchesGrid.innerHTML = '<p class="col-span-full text-center text-slate-400 py-12">Could not load launches.</p>';
  }
}

function displayFeaturedLaunch(launch) {
  var launchDate = launch.net.slice(0, 10);
  var launchTime = launch.net.slice(11, 16) + " UTC";
  var daysLeft = Math.ceil((new Date(launch.net) - new Date()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) {
    daysLeft = 0;
  }
  var imgUrl = (launch.image && (launch.image.image_url || launch.image.thumbnail_url)) ? (launch.image.image_url || launch.image.thumbnail_url) : "./assets/images/launch-placeholder.png";
  var missionDesc = launch.mission ? launch.mission.description : "No mission description available.";
  var country = launch.pad.country ? launch.pad.country.alpha_3_code : "";

  var badgeClass = "bg-blue-500";
  if (launch.status.abbrev === "Go") {
    badgeClass = "bg-green-500";
  } else if (launch.status.abbrev === "TBC") {
    badgeClass = "bg-slate-700";
  }

  featuredLaunch.innerHTML = `
    <div class="relative bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all">
      <div class="absolute inset-0 bg-linear-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-6 p-8">
        <div class="flex flex-col justify-between">
          <div>
            <div class="flex items-center gap-3 mb-4">
              <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold flex items-center gap-2">
                <i class="fas fa-star"></i>
                Featured Launch
              </span>
              <span class="px-4 py-1.5 ${badgeClass} text-white rounded-full text-sm font-semibold">
                ${launch.status.abbrev}
              </span>
            </div>
            <h3 class="text-3xl font-bold mb-3 leading-tight">${launch.name}</h3>
            <div class="flex flex-col xl:flex-row xl:items-center gap-4 mb-6 text-slate-400">
              <div class="flex items-center gap-2">
                <i class="fas fa-building"></i>
                <span>${launch.launch_service_provider.name}</span>
              </div>
              <div class="flex items-center gap-2">
                <i class="fas fa-rocket"></i>
                <span>${launch.rocket.configuration.name}</span>
              </div>
            </div>
            <div class="inline-flex items-center gap-3 px-6 py-3 bg-linear-to-r from-blue-500/20 to-purple-500/20 rounded-xl mb-6">
              <i class="fas fa-clock text-2xl text-blue-400"></i>
              <div>
                <p class="text-2xl font-bold text-blue-400">${daysLeft}</p>
                <p class="text-xs text-slate-400">Days Until Launch</p>
              </div>
            </div>
            <div class="grid xl:grid-cols-2 gap-4 mb-6">
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                  <i class="fas fa-calendar"></i>
                  Launch Date
                </p>
                <p class="font-semibold">${launchDate}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                  <i class="fas fa-clock"></i>
                  Launch Time
                </p>
                <p class="font-semibold">${launchTime}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                  <i class="fas fa-map-marker-alt"></i>
                  Location
                </p>
                <p class="font-semibold text-sm">${launch.pad.location.name}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                  <i class="fas fa-globe"></i>
                  Country
                </p>
                <p class="font-semibold">${country}</p>
              </div>
            </div>
            <p class="text-slate-300 leading-relaxed mb-6">${missionDesc}</p>
          </div>
          <div class="flex flex-col md:flex-row gap-3">
            <button class="flex-1 self-start md:self-center px-6 py-3 bg-blue-500 rounded-xl hover:bg-blue-600 transition-colors font-semibold flex items-center justify-center gap-2">
              <i class="fas fa-info-circle"></i>
              View Full Details
            </button>
            <div class="icons self-end md:self-center">
              <button class="px-4 py-3 bg-slate-700 rounded-xl hover:bg-slate-600 transition-colors">
                <i class="far fa-heart"></i>
              </button>
              <button class="px-4 py-3 bg-slate-700 rounded-xl hover:bg-slate-600 transition-colors">
                <i class="fas fa-bell"></i>
              </button>
            </div>
          </div>
        </div>
        <div class="relative h-full min-h-[400px]">
          <div class="relative h-full min-h-[400px] rounded-2xl overflow-hidden bg-slate-900/50">
            <img src="${imgUrl}" alt="${launch.name}" class="absolute inset-0 w-full h-full object-cover" onerror="this.onerror=null; this.src='./assets/images/launch-placeholder.png'" />
            <div class="absolute inset-0 bg-linear-to-t from-slate-900 via-transparent to-transparent"></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function displayLaunchesGrid(launches) {
  var box = "";
  for (var i = 1; i < launches.length; i++) {
    var launch = launches[i];
    var imgUrl = (launch.image && (launch.image.thumbnail_url || launch.image.image_url)) || "./assets/images/launch-placeholder.png";
    var launchDate = launch.net.slice(0, 10);
    var launchTime = launch.net.slice(11, 16) + " UTC";

    var badgeClass = "bg-blue-500";
    if (launch.status.abbrev === "Go") {
      badgeClass = "bg-green-500";
    } else if (launch.status.abbrev === "TBC") {
      badgeClass = "bg-slate-700";
    }

    box += `
      <div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group cursor-pointer">
        <div class="relative h-48 bg-slate-900/50 flex items-center justify-center overflow-hidden">
          <img src="${imgUrl}" alt="${launch.name}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" onerror="this.onerror=null; this.src='./assets/images/launch-placeholder.png'" />
          <div class="absolute top-3 right-3">
            <span class="px-3 py-1 ${badgeClass} text-white backdrop-blur-sm rounded-full text-xs font-semibold">
              ${launch.status.abbrev}
            </span>
          </div>
        </div>
        <div class="p-5">
          <div class="mb-3">
            <h4 class="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors">
              ${launch.name}
            </h4>
            <p class="text-sm text-slate-400 flex items-center gap-2">
              <i class="fas fa-building text-xs"></i>
              ${launch.launch_service_provider.name}
            </p>
          </div>
          <div class="space-y-2 mb-4">
            <div class="flex items-center gap-2 text-sm">
              <i class="fas fa-calendar text-slate-500 w-4"></i>
              <span class="text-slate-300">${launchDate}</span>
            </div>
            <div class="flex items-center gap-2 text-sm">
              <i class="fas fa-clock text-slate-500 w-4"></i>
              <span class="text-slate-300">${launchTime}</span>
            </div>
            <div class="flex items-center gap-2 text-sm">
              <i class="fas fa-rocket text-slate-500 w-4"></i>
              <span class="text-slate-300">${launch.rocket.configuration.name}</span>
            </div>
            <div class="flex items-center gap-2 text-sm">
              <i class="fas fa-map-marker-alt text-slate-500 w-4"></i>
              <span class="text-slate-300 line-clamp-1">${launch.pad.location.name}</span>
            </div>
          </div>
          <div class="flex items-center gap-2 pt-4 border-t border-slate-700">
            <button class="flex-1 px-4 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors text-sm font-semibold">
              Details
            </button>
            <button class="px-3 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors">
              <i class="far fa-heart"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  }
  launchesGrid.innerHTML = box;
}

async function getPlanets() {
  try {
    var response = await fetch("https://solar-system-opendata-proxy.vercel.app/api/planets");
    if (!response.ok) {
      throw new Error("API error: " + response.status);
    }
    var data = await response.json();
    var planets = data.bodies;

    planets.sort(function (a, b) {
      return a.semimajorAxis - b.semimajorAxis;
    });

    displayPlanetsGrid(planets);
    displayPlanetsTable(planets);

    for (var i = 0; i < planets.length; i++) {
      if (planets[i].englishName === "Earth") {
        displayPlanetDetails(planets[i]);
        break;
      }
    }
  } catch (error) {
    console.log(error);
  }
}

function displayPlanetsGrid(planets) {
  var box = "";
  for (var i = 0; i < planets.length; i++) {
    var planet = planets[i];
    var key = planet.englishName.toLowerCase();
    var color = planetColors[key] || "#3b82f6";
    var au = (planet.semimajorAxis / 149597870.7).toFixed(2);

    box += `
      <div
        class="planet-card bg-slate-800/50 border border-slate-700 rounded-2xl p-4 transition-all cursor-pointer group"
        data-planet-id="${planet.id}"
        style="--planet-color: ${color}"
        onmouseover="this.style.borderColor='${color}80'"
        onmouseout="this.style.borderColor='#334155'"
        onclick="getPlanetDetails('${planet.id}')"
      >
        <div class="relative mb-3 h-24 flex items-center justify-center">
          <img
            class="w-20 h-20 object-contain group-hover:scale-110 transition-transform"
            src="./assets/images/${key}.png"
            alt="${planet.englishName}"
          />
        </div>
        <h4 class="font-semibold text-center text-sm">${planet.englishName}</h4>
        <p class="text-xs text-slate-400 text-center">${au} AU</p>
      </div>
    `;
  }
  planetsGrid.innerHTML = box;
}

async function getPlanetDetails(planetId) {
  try {
    var response = await fetch("https://solar-system-opendata-proxy.vercel.app/api/planets");
    if (!response.ok) {
      throw new Error("API error: " + response.status);
    }
    var data = await response.json();
    var planets = data.bodies;

    for (var i = 0; i < planets.length; i++) {
      if (planets[i].id === planetId) {
        displayPlanetDetails(planets[i]);
        break;
      }
    }
  } catch (error) {
    console.log(error);
  }
}

function displayPlanetDetails(planet) {
  var key = planet.englishName.toLowerCase();
  document.getElementById("planet-detail-image").src = "./assets/images/" + key + ".png";
  document.getElementById("planet-detail-image").alt = planet.englishName;
  document.getElementById("planet-detail-name").textContent = planet.englishName;
  document.getElementById("planet-detail-description").textContent = planet.description;

  document.getElementById("planet-distance").textContent = (planet.semimajorAxis / 1000000).toFixed(1) + "M km";
  document.getElementById("planet-radius").textContent = Math.round(planet.meanRadius) + " km";
  document.getElementById("planet-mass").textContent = planet.mass.massValue + " × 10^" + planet.mass.massExponent + " kg";
  document.getElementById("planet-density").textContent = planet.density + " g/cm³";
  document.getElementById("planet-orbital-period").textContent = planet.sideralOrbit + " days";
  document.getElementById("planet-rotation").textContent = planet.sideralRotation + " hours";
  document.getElementById("planet-moons").textContent = planet.moons ? planet.moons.length : 0;
  document.getElementById("planet-gravity").textContent = planet.gravity + " m/s²";

  document.getElementById("planet-discoverer").textContent = planet.discoveredBy || "Known since antiquity";
  document.getElementById("planet-discovery-date").textContent = planet.discoveryDate || "Ancient";
  document.getElementById("planet-body-type").textContent = planet.bodyType;
  document.getElementById("planet-volume").textContent = planet.vol.volValue + " × 10^" + planet.vol.volExponent + " km³";

  document.getElementById("planet-perihelion").textContent = (planet.perihelion / 1000000).toFixed(1) + "M km";
  document.getElementById("planet-aphelion").textContent = (planet.aphelion / 1000000).toFixed(1) + "M km";
  document.getElementById("planet-eccentricity").textContent = planet.eccentricity;
  document.getElementById("planet-inclination").textContent = planet.inclination + "°";
  document.getElementById("planet-axial-tilt").textContent = planet.axialTilt + "°";
  document.getElementById("planet-temp").textContent = planet.avgTemp ? (planet.avgTemp - 273) + "°C" : "N/A";
  document.getElementById("planet-escape").textContent = (planet.escape / 1000).toFixed(1) + " km/s";

  var factsHtml = "";
  var facts = [
    "Mass: " + planet.mass.massValue + " × 10^" + planet.mass.massExponent + " kg",
    "Surface gravity: " + planet.gravity + " m/s²",
    "Density: " + planet.density + " g/cm³",
    "Axial tilt: " + planet.axialTilt + "°"
  ];
  for (var i = 0; i < facts.length; i++) {
    factsHtml += `
      <li class="flex items-start">
        <i class="fas fa-check text-green-400 mt-1 mr-2"></i>
        <span class="text-slate-300">${facts[i]}</span>
      </li>
    `;
  }
  document.getElementById("planet-facts").innerHTML = factsHtml;
}

function displayPlanetsTable(planets) {
  var rows = "";
  var earthMass = 5.97237 * Math.pow(10, 24);

  for (var i = 0; i < planets.length; i++) {
    var planet = planets[i];
    var key = planet.englishName.toLowerCase();
    var color = planetColors[key] || "#3b82f6";
    var au = (planet.semimajorAxis / 149597870.7).toFixed(2);
    var diameter = Math.round(planet.meanRadius * 2);
    var planetMass = planet.mass.massValue * Math.pow(10, planet.mass.massExponent);
    var relativeMass = (planetMass / earthMass).toFixed(3);
    var orbitText = planet.sideralOrbit > 700 ? (planet.sideralOrbit / 365.25).toFixed(1) + " years" : Math.round(planet.sideralOrbit) + " days";
    var moonsCount = planet.moons ? planet.moons.length : 0;

    rows += `
      <tr class="hover:bg-slate-800/30 transition-colors cursor-pointer" onclick="getPlanetDetails('${planet.id}')">
        <td class="px-4 md:px-6 py-3 md:py-4 sticky left-0 bg-slate-800 z-10">
          <div class="flex items-center space-x-2 md:space-x-3">
            <div class="w-6 h-6 md:w-8 md:h-8 rounded-full flex-shrink-0" style="background-color: ${color}"></div>
            <span class="font-semibold text-sm md:text-base whitespace-nowrap">${planet.englishName}</span>
          </div>
        </td>
        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${au}</td>
        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${diameter}</td>
        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${relativeMass}</td>
        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${orbitText}</td>
        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${moonsCount}</td>
        <td class="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
          <span class="px-2 py-1 rounded text-xs bg-blue-500/20 text-blue-400">${planet.type}</span>
        </td>
      </tr>
    `;
  }
  planetComparisonTbody.innerHTML = rows;
}

getApod();
getLaunches();
getPlanets();
