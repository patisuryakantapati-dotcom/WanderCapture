// Update Navigation if Logged In
document.addEventListener("DOMContentLoaded", function () {
    const headerActions = document.querySelector('.header-actions');
    const loggedInUserStr = sessionStorage.getItem('loggedInUser');

    if (headerActions && loggedInUserStr) {
        const user = JSON.parse(loggedInUserStr);
        let profileUrl = '';
        if (user.role === 'photographer') {
            const pid = user.photographerId || (user.email ? user.email.split('@')[0] : '1');
            profileUrl = `profile.html?id=${pid}&loggedIn=true&mode=photographer`;
        } else if (user.role === 'explorer' || user.role === 'user') {
            profileUrl = `profile.html?email=${encodeURIComponent(user.email)}&mode=explorer&loggedIn=true`;
        } else {
            profileUrl = 'profile.html?mode=admin';
        }

        let newHtml = `
            <div class="user-menu" style="display: flex; align-items: center; gap: 15px;">
                <div onclick="window.location.href='${profileUrl}'" style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                    <img src="${user.image || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user.name || user.email) + '&background=ff7f50&color=fff'}" alt="Profile" class="header-avatar" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover;">
                    <span style="font-weight: 600; color: #333;">${user.name ? user.name.split(' ')[0] : 'Profile'}</span>
                </div>
                <button onclick="logout(event)" style="background: none; border: 1px solid #ff7f50; color: #ff7f50; padding: 5px 12px; border-radius: 5px; cursor: pointer; font-weight: 500;">Logout</button>
            </div>
        `;

        const authButtons = headerActions.querySelector('.auth-buttons');
        const userMenu = headerActions.querySelector('.user-menu');

        if (authButtons) {
            authButtons.innerHTML = newHtml;
            authButtons.className = 'logged-in-actions';
        } else if (userMenu) {
            userMenu.outerHTML = newHtml;
        } else {
            headerActions.insertAdjacentHTML('beforeend', newHtml);
        }
    } else if (headerActions && !loggedInUserStr) {
        // if not logged in but on profile, maybe redirect to login or show auth buttons
        const userMenu = headerActions.querySelector('.user-menu');
        if (userMenu) {
            userMenu.outerHTML = `
            <div class="auth-buttons">
                <a href="login.html" class="login-btn">Log In</a>
                <a href="signup.html" class="signup-btn">Sign Up</a>
            </div>
            `;
        }
    }
});

window.logout = function (e) {
    if (e) e.preventDefault();
    sessionStorage.removeItem('loggedInUser');
    window.location.href = 'index.html';
};

// Page Load Message
window.addEventListener("load", function () {
    console.log("Welcome to WanderCapture!");
});


// Book Shoot Button Action
const bookBtn = document.querySelector(".hero button");

if (bookBtn) {
    bookBtn.addEventListener("click", function () {
        alert("Redirecting to booking page...");
    });
}


// Smooth Scrolling for Navigation Links
document.querySelectorAll("nav a").forEach(link => {
    link.addEventListener("click", function (e) {
        const target = this.getAttribute("href");

        if (target.startsWith("#")) {
            e.preventDefault();
            document.querySelector(target).scrollIntoView({
                behavior: "smooth"
            });
        }
    });
});


// Simple Fade In Animation
document.addEventListener("DOMContentLoaded", function () {
    const hero = document.querySelector(".hero");

    hero.style.opacity = "0";
    hero.style.transition = "opacity 1.5s";

    setTimeout(() => {
        hero.style.opacity = "1";
    }, 200);
});

// Fetch Popular Destinations from Backend
document.addEventListener("DOMContentLoaded", async function () {
    const placesGrid = document.getElementById("placesGrid");
    if (placesGrid) {
        try {
            const response = await fetch("http://localhost:8000/places");
            if (response.ok) {
                const places = await response.json();
                if (places && places.length > 0) {
                    placesGrid.innerHTML = ""; // Clear fallback
                    places.forEach(place => {
                        const card = document.createElement("div");
                        card.className = "place-card";
                        card.style.cursor = "pointer";
                        card.innerHTML = `
                            <img src="${place.image}" alt="${place.name}" class="places-image"
                                onerror="this.src='https://images.unsplash.com/photo-1506748686214-e9df14d4d9d0?auto=format&fit=crop&w=600&q=80'">
                            <div class="place-info">
                                <h3>${place.name}</h3>
                            </div>
                        `;
                        card.addEventListener("click", () => window.location.href = `place.html?id=${place.id}`);
                        placesGrid.appendChild(card);
                    });
                }
            }
        } catch (error) {
            console.error("Backend offline, relying on default places in HTML.", error);
        }
    }

    const photographersGrid = document.getElementById("photographersGrid");
    if (photographersGrid) {
        try {
            const pResponse = await fetch("http://localhost:8000/photographers");
            if (pResponse.ok) {
                const photographers = await pResponse.json();
                if (photographers && photographers.length > 0) {
                    photographersGrid.innerHTML = "";
                    photographers.forEach(photographer => {
                        const card = document.createElement("div");
                        card.className = "place-card";
                        card.style.cursor = "pointer";
                        card.innerHTML = `
                            <img src="${photographer.image || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(photographer.name)}" alt="${photographer.name}" class="places-image" style="object-fit: cover;">
                            <div class="place-info">
                                <h3>${photographer.name}</h3>
                            </div>
                        `;
                        card.addEventListener("click", () => window.location.href = `profile.html?id=${photographer.id}`);
                        photographersGrid.appendChild(card);
                    });
                }
            }
        } catch (error) {
            console.error("Backend offline, relying on default photographers in HTML.", error);
        }
    }

    // Search functionality
    const searchBtn = document.getElementById("searchBtn");
    const searchInput = document.getElementById("searchInput");
    if (searchBtn && searchInput) {
        // Also trigger on ENTER
        searchInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter") searchBtn.click();
        });

        // Get or create dropdown container
        const searchContainer = searchInput.parentElement;
        let dropdown = document.getElementById("searchDropdown");
        if (!dropdown) {
            dropdown = document.createElement("div");
            dropdown.className = "search-dropdown";
            dropdown.id = "searchDropdown";
            searchContainer.appendChild(dropdown);
        }

        // Hide dropdown when clicking outside
        document.addEventListener("click", (e) => {
            if (!searchContainer.contains(e.target)) {
                dropdown.classList.remove("active");
            }
        });

        // Trigger search on input (2 or more letters)
        searchInput.addEventListener("input", () => {
            const query = searchInput.value.trim();
            if (query.length >= 2 || query.length === 0) {
                searchBtn.click();
            } else {
                dropdown.classList.remove("active");
            }
        });

        searchBtn.addEventListener("click", async () => {
            const query = searchInput.value.trim();
            if (!query) {
                dropdown.classList.remove("active");
                // Reload all places
                if (placesGrid) placesGrid.innerHTML = "";
                const response = await fetch("http://localhost:8000/places").catch(() => null);
                if (response && response.ok) {
                    const places = await response.json();
                    places.forEach(place => {
                        const card = document.createElement("div");
                        card.className = "place-card";
                        card.style.cursor = "pointer";
                        card.innerHTML = `
                            <img src="${place.image}" alt="${place.name}" class="places-image"
                                onerror="this.src='https://images.unsplash.com/photo-1506748686214-e9df14d4d9d0?auto=format&fit=crop&w=600&q=80'">
                            <div class="place-info">
                                <h3>${place.name}</h3>
                            </div>
                        `;
                        card.addEventListener("click", () => window.location.href = `place.html?id=${place.id}`);
                        placesGrid.appendChild(card);
                    });
                }

                // Reload all photographers
                if (photographersGrid) photographersGrid.innerHTML = "";
                const pResponse = await fetch("http://localhost:8000/photographers").catch(() => null);
                if (pResponse && pResponse.ok) {
                    const phs = await pResponse.json();
                    phs.forEach(photographer => {
                        const card = document.createElement("div");
                        card.className = "place-card";
                        card.style.cursor = "pointer";
                        card.innerHTML = `
                            <img src="${photographer.image || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(photographer.name)}" alt="${photographer.name}" class="places-image" style="object-fit: cover;">
                            <div class="place-info">
                                <h3>${photographer.name}</h3>
                            </div>
                        `;
                        card.addEventListener("click", () => window.location.href = `profile.html?id=${photographer.id}`);
                        photographersGrid.appendChild(card);
                    });
                }
                return;
            }
            try {
                const response = await fetch(`http://localhost:8000/search?q=${encodeURIComponent(query)}`);
                if (response.ok) {
                    const data = await response.json();

                    // --- DROPDOWN LOGIC ---
                    dropdown.innerHTML = "";
                    let hasResults = false;
                    const results = data.places || [];
                    if (results.length > 0) {
                        hasResults = true;
                        results.forEach(place => {
                            const item = document.createElement("div");
                            item.className = "dropdown-item";
                            item.innerHTML = `<i class="fas fa-map-marker-alt" style="color: #ff7f50;"></i> ${place.name}`;
                            item.addEventListener("click", () => {
                                window.location.href = `place.html?id=${place.id}`;
                            });
                            dropdown.appendChild(item);
                        });
                    }

                    const pResults = data.photographers || [];
                    if (pResults.length > 0) {
                        hasResults = true;
                        pResults.forEach(photographer => {
                            const item = document.createElement("div");
                            item.className = "dropdown-item";
                            item.innerHTML = `<i class="fas fa-camera" style="color: #3349b7;"></i> ${photographer.name}`;
                            item.addEventListener("click", () => {
                                window.location.href = `profile.html?id=${photographer.id}`;
                            });
                            dropdown.appendChild(item);
                        });
                    }

                    if (hasResults) {
                        dropdown.classList.add("active");
                    } else {
                        dropdown.classList.remove("active");
                    }
                    // --- END DROPDOWN LOGIC ---

                    // Grid updates
                    if (placesGrid) {
                        placesGrid.innerHTML = "";
                        if (results.length === 0) {
                            placesGrid.innerHTML = "<p style='text-align: center; width: 100%; color: #888;'>No places found matching your search.</p>";
                        } else {
                            results.forEach(place => {
                                const card = document.createElement("div");
                                card.className = "place-card";
                                card.style.cursor = "pointer";
                                card.innerHTML = `
                                    <img src="${place.image}" alt="${place.name}" class="places-image"
                                        onerror="this.src='https://images.unsplash.com/photo-1506748686214-e9df14d4d9d0?auto=format&fit=crop&w=600&q=80'">
                                    <div class="place-info">
                                        <h3>${place.name}</h3>
                                    </div>
                                `;
                                card.addEventListener("click", () => window.location.href = `place.html?id=${place.id}`);
                                placesGrid.appendChild(card);
                            });
                        }
                    }
                    if (photographersGrid) {
                        photographersGrid.innerHTML = "";
                        if (pResults.length === 0) {
                            photographersGrid.innerHTML = "<p style='text-align: center; width: 100%; color: #888;'>No photographers found.</p>";
                        } else {
                            pResults.forEach(photographer => {
                                const card = document.createElement("div");
                                card.className = "place-card";
                                card.style.cursor = "pointer";
                                card.innerHTML = `
                                    <img src="${photographer.image || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(photographer.name)}" alt="${photographer.name}" class="places-image" style="object-fit: cover;">
                                    <div class="place-info">
                                        <h3>${photographer.name}</h3>
                                    </div>
                                `;
                                card.addEventListener("click", () => window.location.href = `profile.html?id=${photographer.id}`);
                                photographersGrid.appendChild(card);
                            });
                        }
                    }
                }
            } catch (error) {
                alert("Search requires the backend to be running!");
            }
        });
    }
});