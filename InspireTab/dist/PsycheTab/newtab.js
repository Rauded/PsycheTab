document.addEventListener("DOMContentLoaded", async () => {
    try {
        const collages = await localforage.getItem('collages') || [];

        if (collages.length === 0 || !Array.isArray(collages)) {
            displayEmptyState();
            return;
        }

        let currentIndex = parseInt(localStorage.getItem('collageIndex')) || 0;
        let lastRotationTime = parseInt(localStorage.getItem('lastRotationTime')) || 0;
        const rotationFreq = localStorage.getItem('rotationFreq') || 'tab';
        const now = Date.now();

        // Determine if we should rotate to the next collage
        let shouldRotate = false;
        if (rotationFreq === 'tab') {
            shouldRotate = true;
        } else if (rotationFreq === '15min' && now - lastRotationTime > 15 * 60 * 1000) {
            shouldRotate = true;
        } else if (rotationFreq === '1hour' && now - lastRotationTime > 60 * 60 * 1000) {
            shouldRotate = true;
        } else if (rotationFreq === '1day' && now - lastRotationTime > 24 * 60 * 60 * 1000) {
            shouldRotate = true;
        }

        if (shouldRotate || collages.length === 1) {
            currentIndex = (collages.length === 1) ? 0 : currentIndex + 1;
            localStorage.setItem('collageIndex', currentIndex);
            localStorage.setItem('lastRotationTime', now);
        }

        const selectedCollageObj = collages[currentIndex % collages.length];
        const layoutElements = selectedCollageObj.layout || selectedCollageObj; // Backward compatibility fallback

        renderCollage(layoutElements);
    } catch (err) {
        console.error("Error loading collages from storage:", err);
    }
});

function displayEmptyState() {
    const container = document.getElementById('collage-container');
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.justifyContent = 'center';
    container.style.alignItems = 'center';
    container.style.color = 'rgba(255,255,255,0.5)';
    container.style.fontFamily = 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

    container.innerHTML = `
        <h2 style="font-weight: 300; letter-spacing: 1px; margin-bottom: 10px;">No Collage Found</h2>
        <p style="font-size: 14px;">Right click the extension icon -> Options to construct a seamless background.</p>
    `;
}

function renderCollage(layoutElements) {
    const container = document.getElementById('collage-container');

    // Backward compatibility / migration check
    if (layoutElements && layoutElements.length > 0 && typeof layoutElements[0] === 'string') {
        container.style.display = 'flex';
        container.style.justifyContent = 'center';
        container.style.alignItems = 'center';
        container.innerHTML = `<div style="color: #ff4444; font-family: sans-serif; padding: 20px;">Old layout format detected. Please delete all collages in settings and recreate new layouts.</div>`;
        return;
    }

    if (!layoutElements || layoutElements.length === 0) {
        displayEmptyState();
        return;
    }

    // Directly apply the exact builder coordinates
    layoutElements.forEach(el => {
        const img = new Image();
        img.src = el.src;
        img.className = 'collage-img';

        // Use percentages strictly to maintain 16:9 responsive bounds seamlessly
        img.style.left = `${el.x}%`;
        img.style.top = `${el.y}%`;
        img.style.width = `${el.w}%`;
        img.style.height = `${el.h}%`;

        if (el.z !== undefined) {
            img.style.zIndex = el.z;
        }

        if (el.r) {
            img.style.transform = `rotate(${el.r}deg)`;
        }

        container.appendChild(img);
    });
}
