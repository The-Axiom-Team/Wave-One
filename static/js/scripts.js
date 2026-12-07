let currentTrack = null;
let currentArtist = null;
let currentAlbum = null;
let structure = [];
let audioContext = null;
let analyser = null;
let dataArray = null;
let animationId = null;
let sourceNode = null;
let gainNode = null;
let isDraggingProgress = false;
let pendingSeekTime = null;
let sidebarGlowAnimationId = null;
let trackGlowAnimationId = null;
let pitchMode = 0;
let loopMode = 0;

document.addEventListener('DOMContentLoaded', () => {
    loadStructure();
    setupPlayer();
});

async function loadStructure() {
    try {
        const response = await fetch('/api/structure');
        const data = await response.json();
        console.log('API Response:', data);
        structure = data;
        renderSidebar();
    } catch (error) {
        console.error('Error loading structure:', error);
    }
}

function setupPlayer() {
    const audioPlayer = document.getElementById('audioPlayer');
    const playBtn = document.getElementById('playBtn');
    const pitchBtn = document.getElementById('pitchBtn');
    const loopBtn = document.getElementById('loopBtn');
    const progressBar = document.getElementById('progressBar');
    const progressFill = document.getElementById('progressFill');
    const currentTime = document.getElementById('currentTime');
    const totalTime = document.getElementById('totalTime');
    const volumeSlider = document.getElementById('volumeSlider');
    
    let isBoosted = false;
    
    audioPlayer.preservesPitch = false;
    audioPlayer.playbackRate = 1.0;
    
    function updatePitchButton() {
        if (pitchMode === 0) {
            pitchBtn.title = 'Normal';
            pitchBtn.style.color = '#fff';
            pitchBtn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>';
        } else if (pitchMode === 1) {
            pitchBtn.title = 'Slowed Pitch';
            pitchBtn.style.color = '#fff';
            pitchBtn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/><path d="M18 12h-2v4h-2v-4h-2v-2h2V8h2v2h2v2z"/></svg>';
        } else if (pitchMode === 2) {
            pitchBtn.title = 'Ultra Slowed Pitch';
            pitchBtn.style.color = '#fff';
            pitchBtn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/><path d="M16 12h-1v4h-1v-4h-1v-2h1V8h1v2h1v2z"/></svg>';
        }
    }
    
    function updateLoopButton() {
        if (loopMode === 0) {
            loopBtn.title = 'Loop Off';
            loopBtn.style.color = '#fff';
            loopBtn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" opacity="0.4"><path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/></svg>';
        } else if (loopMode === 1) {
            loopBtn.title = 'Loop All';
            loopBtn.style.color = '#fff';
            loopBtn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" opacity="1"><path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/></svg>';
        } else if (loopMode === 2) {
            loopBtn.title = 'Loop One';
            loopBtn.style.color = '#fff';
            loopBtn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" opacity="1"><path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/><text x="12" y="16" text-anchor="middle" fill="currentColor" font-size="8" font-weight="bold">1</text></svg>';
        }
    }
    
    function initAudioContext() {
        if (!audioContext) {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            gainNode = audioContext.createGain();
            analyser = audioContext.createAnalyser();
            analyser.fftSize = 256;
            sourceNode = audioContext.createMediaElementSource(audioPlayer);
            sourceNode.connect(gainNode);
            gainNode.connect(analyser);
            analyser.connect(audioContext.destination);
            dataArray = new Uint8Array(analyser.frequencyBinCount);
        }
    }
    
    async function loadVolumeSetting() {
        try {
            const response = await fetch('/api/volume');
            const data = await response.json();
            const savedVolume = data.volume;
            volumeSlider.value = savedVolume;
            applyVolume(savedVolume);
        } catch (error) {
            console.error('Error loading volume setting:', error);
        }
    }
    
    function applyVolume(value) {
        if (value > 100) {
            initAudioContext();
            if (audioContext.state === 'suspended') {
                audioContext.resume();
            }
            const boostLevel = 1 + ((value - 100) / 100) * 2;
            gainNode.gain.value = boostLevel;
            audioPlayer.volume = 1.0;
            isBoosted = true;
        } else {
            if (gainNode) {
                gainNode.gain.value = 1.0;
            }
            audioPlayer.volume = value / 100;
            isBoosted = false;
        }
    }
    
    async function saveVolumeSetting(value) {
        try {
            await fetch('/api/volume', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ volume: value })
            });
        } catch (error) {
            console.error('Error saving volume setting:', error);
        }
    }
    
    loadVolumeSetting();
    
    playBtn.addEventListener('click', () => {
        if (audioPlayer.paused) {
            initAudioContext();
            if (audioContext.state === 'suspended') {
                audioContext.resume();
            }
            audioPlayer.play();
            playBtn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>';
        } else {
            audioPlayer.pause();
            playBtn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
        }
    });
    
    loopBtn.addEventListener('click', () => {
        loopMode = (loopMode + 1) % 3;
        
        if (loopMode === 0) {
            audioPlayer.loop = false;
        } else if (loopMode === 1) {
            audioPlayer.loop = true;
        } else if (loopMode === 2) {
            audioPlayer.loop = true;
        }
        
        updateLoopButton();
    });
    
    pitchBtn.addEventListener('click', () => {
        pitchMode = (pitchMode + 1) % 3;
        
        if (pitchMode === 0) {
            audioPlayer.playbackRate = 1.0;
        } else if (pitchMode === 1) {
            audioPlayer.playbackRate = 0.85;
        } else if (pitchMode === 2) {
            audioPlayer.playbackRate = 0.70;
        }
        
        updatePitchButton();
    });
    
    audioPlayer.addEventListener('timeupdate', () => {
        if (!isDraggingProgress) {
            const progress = (audioPlayer.currentTime / audioPlayer.duration) * 100;
            progressFill.style.width = progress + '%';
            currentTime.textContent = formatTime(audioPlayer.currentTime);
        }
    });
    
    audioPlayer.addEventListener('loadedmetadata', () => {
        totalTime.textContent = formatTime(audioPlayer.duration);
    });
    
    audioPlayer.addEventListener('ended', () => {
        if (loopMode === 1 && currentArtist) {
            const trackItems = document.querySelectorAll('.track-item');
            const currentIndex = Array.from(trackItems).findIndex(item => item.classList.contains('active'));
            
            if (currentIndex !== -1 && currentIndex + 1 < trackItems.length) {
                const nextTrack = trackItems[currentIndex + 1];
                nextTrack.click();
            } else if (trackItems.length > 0) {
                trackItems[0].click();
            }
        }
    });
    
    progressBar.addEventListener('mousedown', (e) => {
        e.preventDefault();
        isDraggingProgress = true;
        updateProgressUI(e);
    });
    
    document.addEventListener('mousemove', (e) => {
        if (isDraggingProgress) {
            e.preventDefault();
            updateProgressUI(e);
        }
    });
    
    document.addEventListener('mouseup', (e) => {
        if (isDraggingProgress) {
            isDraggingProgress = false;
            if (pendingSeekTime !== null) {
                audioPlayer.currentTime = pendingSeekTime;
                pendingSeekTime = null;
            }
        }
    });
    
    progressBar.addEventListener('click', (e) => {
        const rect = progressBar.getBoundingClientRect();
        const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        audioPlayer.currentTime = percent * audioPlayer.duration;
        progressFill.style.width = percent * 100 + '%';
        currentTime.textContent = formatTime(percent * audioPlayer.duration);
    });
    
    function updateProgressUI(e) {
        const rect = progressBar.getBoundingClientRect();
        const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        pendingSeekTime = percent * audioPlayer.duration;
        progressFill.style.width = percent * 100 + '%';
        currentTime.textContent = formatTime(pendingSeekTime);
    }
    
    volumeSlider.addEventListener('input', () => {
        const value = parseInt(volumeSlider.value);
        applyVolume(value);
    });
    
    volumeSlider.addEventListener('change', () => {
        const value = parseInt(volumeSlider.value);
        saveVolumeSetting(value);
    });
    
    audioPlayer.addEventListener('play', () => {
        if (isBoosted && gainNode) {
            const value = parseInt(volumeSlider.value);
            const boostLevel = 1 + ((value - 100) / 100) * 2;
            gainNode.gain.value = boostLevel;
            audioPlayer.volume = 1.0;
        }
    });
    
    updatePitchButton();
    updateLoopButton();
}

function formatTime(seconds) {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function renderSidebar() {
    const sidebarNav = document.getElementById('sidebarNav');
    sidebarNav.innerHTML = '';

    if (!structure || structure.length === 0) {
        sidebarNav.innerHTML = '<div style="padding: 15px; color: rgba(255,255,255,0.6);">No artists or categories found</div>';
        return;
    }

    structure.forEach(item => {
        const navItem = document.createElement('div');
        navItem.className = 'nav-item';

        const toggle = document.createElement('button');
        toggle.className = 'nav-toggle';
        
        if (item.type === 'artist') {
            toggle.dataset.artistPath = item.path;
            
            if (item.profile_image) {
                toggle.innerHTML = `<img src="/api/artist_image/${item.path}/${item.profile_image}" class="artist-avatar" alt="${item.name}">${item.name}<span class="artist-playing-icon" style="display: none; margin-left: auto; color: var(--accent);"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>`;
            } else {
                toggle.innerHTML = `<span class="icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4"/><path d="M12 14c-4.42 0-8 2.69-8 6v2h16v-2c0-3.31-3.58-6-8-6z"/></svg></span>${item.name}<span class="artist-playing-icon" style="display: none; margin-left: auto; color: var(--accent);"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>`;
            }
            toggle.onclick = () => {
                const children = navItem.querySelector('.nav-children');
                children.classList.toggle('open');
                loadArtistTracks(item);
                hideSlider();
            };

            const children = document.createElement('div');
            children.className = 'nav-children';

            if (item.albums && item.albums.length > 0) {
                item.albums.forEach(album => {
                    const albumBtn = document.createElement('button');
                    albumBtn.className = 'nav-album';
                    albumBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14.5c-2.49 0-4.5-2.01-4.5-4.5S9.51 7.5 12 7.5s4.5 2.01 4.5 4.5-2.01 4.5-4.5 4.5zm0-5.5c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z"/></svg> ${album.name}`;
                    albumBtn.onclick = (e) => {
                        e.stopPropagation();
                        loadAlbumTracks(item, album);
                        hideSlider();
                    };
                    children.appendChild(albumBtn);
                });
            }

            if (item.singles && item.singles.length > 0) {
                const singlesBtn = document.createElement('button');
                singlesBtn.className = 'nav-album';
                singlesBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg> Singles`;
                singlesBtn.onclick = (e) => {
                    e.stopPropagation();
                    loadSingles(item);
                    hideSlider();
                };
                children.appendChild(singlesBtn);
            }

            navItem.appendChild(toggle);
            navItem.appendChild(children);
        } else {
            toggle.innerHTML = `<span class="icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h6c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm10 0h-6c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h6c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2z"/></svg></span>${item.name}`;
            toggle.onclick = () => {
                loadCategoryTracks(item);
                hideSlider();
            };
            navItem.appendChild(toggle);
        }

        sidebarNav.appendChild(navItem);
    });
}

function hideSlider() {
    const sliderContainer = document.getElementById('sliderContainer');
    if (sliderContainer) {
        sliderContainer.style.display = 'none';
    }
}

function loadArtistTracks(artist) {
    currentArtist = artist;
    currentAlbum = null;
    const trackList = document.getElementById('trackList');
    
    let html = `<div class="section-title">${artist.name} - All Tracks</div>`;
    
    if (artist.albums && artist.albums.length > 0) {
        artist.albums.forEach(album => {
            html += `<div class="section-title" style="color: rgba(255,255,255,0.6);"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14.5c-2.49 0-4.5-2.01-4.5-4.5S9.51 7.5 12 7.5s4.5 2.01 4.5 4.5-2.01 4.5-4.5 4.5zm0-5.5c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z"/></svg> ${album.name}</div>`;
            album.tracks.forEach(track => {
                html += createTrackItem(track, artist.name, album.path);
            });
        });
    }
    
    if (artist.singles && artist.singles.length > 0) {
        html += `<div class="section-title" style="color: rgba(255,255,255,0.6);"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg> Singles</div>`;
        artist.singles.forEach(track => {
            html += createTrackItem(track, artist.name, artist.path);
        });
    }
    
    trackList.innerHTML = html;
    addTrackListeners();
}

function loadAlbumTracks(artist, album) {
    currentArtist = artist;
    currentAlbum = album;
    const trackList = document.getElementById('trackList');
    
    let html = `<div class="section-title">${artist.name} - ${album.name}</div>`;
    
    album.tracks.forEach(track => {
        html += createTrackItem(track, artist.name, album.path);
    });
    
    trackList.innerHTML = html;
    addTrackListeners();
    
    document.querySelectorAll('.nav-album').forEach(btn => btn.classList.remove('active'));
    event.target.closest('.nav-album').classList.add('active');
}

function loadSingles(artist) {
    currentArtist = artist;
    currentAlbum = null;
    const trackList = document.getElementById('trackList');
    
    let html = `<div class="section-title">${artist.name} - Singles</div>`;
    
    artist.singles.forEach(track => {
        html += createTrackItem(track, artist.name, artist.path);
    });
    
    trackList.innerHTML = html;
    addTrackListeners();
}

function loadCategoryTracks(category) {
    currentArtist = null;
    currentAlbum = null;
    const trackList = document.getElementById('trackList');
    
    let html = `<div class="section-title">${category.name}</div>`;
    
    category.tracks.forEach(track => {
        html += createTrackItem(track, category.name, category.path);
    });
    
    trackList.innerHTML = html;
    addTrackListeners();
}

function createTrackItem(track, artist, path) {
    const trackPath = `${path}/${track}`;
    return `
        <div class="track-item" data-track="${trackPath}" data-name="${track}" data-artist="${artist}">
            <span class="track-glow"></span>
            <span class="track-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg></span>
            <span class="track-name">${track}</span>
        </div>
    `;
}

function addTrackListeners() {
    document.querySelectorAll('.track-item').forEach(item => {
        item.addEventListener('click', () => {
            document.querySelectorAll('.track-item').forEach(i => {
                i.classList.remove('active');
                const oldGlow = i.querySelector('.track-glow');
                if (oldGlow) {
                    oldGlow.style.width = '0px';
                    oldGlow.style.opacity = '0.2';
                }
            });
            item.classList.add('active');
            
            const trackPath = item.dataset.track;
            const trackName = item.dataset.name;
            const artist = item.dataset.artist;
            
            currentTrack = { path: trackPath, name: trackName, artist: artist };
            
            playTrack(trackPath, trackName, artist);
        });
    });
}

function playTrack(trackPath, trackName, artist) {
    const audioPlayer = document.getElementById('audioPlayer');
    const audioSource = document.getElementById('audioSource');
    const trackTitle = document.getElementById('currentTrackTitle');
    const trackArtist = document.getElementById('currentTrackArtist');
    const playBtn = document.getElementById('playBtn');
    const pitchBtn = document.getElementById('pitchBtn');
    const loopBtn = document.getElementById('loopBtn');
    
    pitchMode = 0;
    audioPlayer.playbackRate = 1.0;
    pitchBtn.title = 'Normal';
    pitchBtn.style.color = '#fff';
    pitchBtn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>';
    
    if (loopMode === 0 || loopMode === 1) {
        audioPlayer.loop = false;
    } else if (loopMode === 2) {
        audioPlayer.loop = true;
    }
    
    initAudioContextForPlayback();
    
    audioSource.src = `/api/track/${trackPath}`;
    audioPlayer.load();
    audioPlayer.play();
    
    playBtn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>';
    
    trackTitle.textContent = trackName;
    trackArtist.textContent = artist;
    
    document.querySelectorAll('.artist-playing-icon').forEach(icon => {
        icon.style.display = 'none';
    });
    
    const artistToggle = document.querySelector(`.nav-toggle[data-artist-path="${currentArtist ? currentArtist.path : ''}"]`);
    if (artistToggle) {
        const playingIcon = artistToggle.querySelector('.artist-playing-icon');
        if (playingIcon) {
            playingIcon.style.display = 'inline-block';
        }
    }
    
    startSidebarGlowAnimation();
    startTrackGlowAnimation();
}

function initAudioContextForPlayback() {
    const audioPlayer = document.getElementById('audioPlayer');
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        gainNode = audioContext.createGain();
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        sourceNode = audioContext.createMediaElementSource(audioPlayer);
        sourceNode.connect(gainNode);
        gainNode.connect(analyser);
        analyser.connect(audioContext.destination);
        dataArray = new Uint8Array(analyser.frequencyBinCount);
    }
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
}

function startSidebarGlowAnimation() {
    if (sidebarGlowAnimationId) {
        cancelAnimationFrame(sidebarGlowAnimationId);
    }
    
    const sidebarGlow = document.getElementById('sidebarGlow');
    if (!sidebarGlow || !analyser) return;
    
    const dataArrayLocal = new Uint8Array(analyser.frequencyBinCount);
    
    function updateGlow() {
        sidebarGlowAnimationId = requestAnimationFrame(updateGlow);
        
        analyser.getByteFrequencyData(dataArrayLocal);
        
        let sum = 0;
        for (let i = 0; i < dataArrayLocal.length; i++) {
            sum += dataArrayLocal[i];
        }
        const average = sum / dataArrayLocal.length;
        const intensity = average / 355;
        
        sidebarGlow.style.opacity = 0.2 + intensity * 0.5;
        sidebarGlow.style.height = (0 + intensity * 1850) + 'px';
    }
    
    updateGlow();
}

function startTrackGlowAnimation() {
    if (trackGlowAnimationId) {
        cancelAnimationFrame(trackGlowAnimationId);
    }
    
    const trackGlow = document.querySelector('.track-item.active .track-glow');
    if (!trackGlow || !analyser) return;
    
    const dataArrayLocal = new Uint8Array(analyser.frequencyBinCount);
    
    function updateGlow() {
        trackGlowAnimationId = requestAnimationFrame(updateGlow);
        
        analyser.getByteFrequencyData(dataArrayLocal);
        
        let sum = 0;
        for (let i = 0; i < dataArrayLocal.length; i++) {
            sum += dataArrayLocal[i];
        }
        const average = sum / dataArrayLocal.length;
        const intensity = average / 355;
        
        trackGlow.style.opacity = 0.2 + intensity * 0.5;
        trackGlow.style.width = (0 + intensity * 1850) + 'px';
    }
    
    updateGlow();
}