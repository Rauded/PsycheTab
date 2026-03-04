document.addEventListener("DOMContentLoaded", async () => {
    try {
        // Load collages from IndexedDB (saved via options page)
        const collages = await localforage.getItem('collages') || [];
        
        if (collages.length === 0) {
            displayEmptyState();
            return;
        }

        // 1. ROTATION LOGIC: Pick a collage
        // Save the current index in localStorage to rotate sequentially
        let currentIndex = parseInt(localStorage.getItem('collageIndex')) || 0;
        const selectedCollage = collages[currentIndex % collages.length];
        
        // Update index for the NEXT time a tab is opened
        localStorage.setItem('collageIndex', currentIndex + 1);

        // 2. RENDER COLLAGE
        renderCollage(selectedCollage);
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
        <h2 style="font-weight: 300; letter-spacing: 1px; margin-bottom: 10px;">No Images Found</h2>
        <p style="font-size: 14px;">Right click the extension icon -> Options to upload collages.</p>
    `;
}

function renderCollage(images) {
    const container = document.getElementById('collage-container');
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;

    // Use a slightly more restrained scatter formula to avoid images spilling off the edges too much
    images.forEach((imgSrc, i) => {
        const img = new Image();
        img.src = imgSrc;
        img.className = 'collage-img';

        img.onload = () => {
            // ALGORITHM: Intelligent Scatter & Overlap
            
            // 1. Randomize Base Size (Scale between 20% to 50% of screen height)
            const scaleFactor = (Math.random() * 0.3) + 0.2; 
            const targetHeight = containerHeight * scaleFactor;
            const targetWidth = targetHeight * (img.naturalWidth / img.naturalHeight); // Keep aspect ratio

            // 2. Calculate Position (Clustered towards the center, overlapping)
            const maxOffsetX = (containerWidth - targetWidth) / 2;
            const maxOffsetY = (containerHeight - targetHeight) / 2;
            
            // Generate random positions but bias them towards the center (using 1.0 multiplier instead of 1.5 to keep in viewport)
            const randomX = (Math.random() - 0.5) * maxOffsetX * 1.0; 
            const randomY = (Math.random() - 0.5) * maxOffsetY * 1.0;

            // 3. Random Rotation (between -6 and +6 degrees for slightly cleaner imperfection)
            const rotation = (Math.random() - 0.5) * 12; 

            // Apply styles
            img.style.width = `${targetWidth}px`;
            img.style.height = `${targetHeight}px`;
            
            // Center the image absolutely, then translate it by our random offsets
            img.style.left = '50%';
            img.style.top = '50%';
            img.style.transform = `translate(-50%, -50%) translate(${randomX}px, ${randomY}px) rotate(${rotation}deg)`;
            
            // Random Z-index so they overlap naturally
            img.style.zIndex = Math.floor(Math.random() * 100);

            container.appendChild(img);
        };
        
        img.onerror = () => {
            console.warn("Failed to load image for collage");
        };
    });
}
