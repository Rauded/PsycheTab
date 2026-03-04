document.addEventListener("DOMContentLoaded", async () => {
    const imageUpload = document.getElementById('imageUpload');
    const dropZone = document.getElementById('drop-zone');
    const libraryContainer = document.getElementById('library-container');
    const stagingContainer = document.getElementById('staging-container');
    const collagesContainer = document.getElementById('collages-container');
    const saveBtn = document.getElementById('saveCollage');
    const statusText = document.getElementById('status');
    const clearBtn = document.getElementById('clearCollages');
    const clearLibBtn = document.getElementById('clearLibrary');

    let imageLibrary = []; // Array of base64 strings
    let collages = []; // Array of arrays of base64 strings
    let stagingArray = []; // Array of base64 strings currently selected

    // Load data
    try {
        const storedLibrary = await localforage.getItem('imageLibrary');
        const storedCollages = await localforage.getItem('collages');

        imageLibrary = storedLibrary || [];
        collages = storedCollages || [];

        // Migrate existing collages to the library if library is empty
        if (imageLibrary.length === 0 && collages.length > 0) {
            collages.forEach(set => {
                set.forEach(img => {
                    if (!imageLibrary.includes(img)) imageLibrary.push(img);
                });
            });
            await localforage.setItem('imageLibrary', imageLibrary);
        }

        renderState();
    } catch (e) {
        console.error("Error loading data from IndexedDB:", e);
        showStatus("Error loading saved data.", "#ff4444");
    }

    // Drag & Drop Handling
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
    });

    dropZone.addEventListener('drop', (e) => handleFiles(e.dataTransfer.files));
    imageUpload.addEventListener('change', (e) => handleFiles(e.target.files));

    async function handleFiles(files) {
        if (!files || files.length === 0) return;

        const validFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
        if (validFiles.length === 0) {
            showStatus("Please drop valid image files.", "#ff4444");
            return;
        }

        showStatus("Processing and uploading images...", "#ffffff");

        try {
            const fileReaders = validFiles.map(file => {
                return new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = e => resolve(e.target.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                });
            });

            const newImages = await Promise.all(fileReaders);

            let addedCount = 0;
            newImages.forEach(img => {
                if (!imageLibrary.includes(img)) {
                    imageLibrary.push(img);
                    addedCount++;
                }
                stagingArray.push(img); // Auto-add to staging for convenience
            });

            await localforage.setItem('imageLibrary', imageLibrary);

            showStatus(`Successfully uploaded ${addedCount} new image(s) to library.`, "#4CAF50");
            setTimeout(() => { showStatus(""); }, 3000);

            renderState();
            imageUpload.value = ''; // Reset input
        } catch (e) {
            console.error("Upload error:", e);
            showStatus("An error occurred while reading the images.", "#ff4444");
        }
    }

    function renderState() {
        renderLibrary();
        renderStaging();
        renderCollages();
    }

    function renderLibrary() {
        libraryContainer.innerHTML = '';
        if (imageLibrary.length === 0) {
            libraryContainer.innerHTML = '<div class="empty-text">No images in library. Upload some above!</div>';
            return;
        }

        // Render in reverse so newest is first
        [...imageLibrary].reverse().forEach((imgBase64, reverseIndex) => {
            const index = imageLibrary.length - 1 - reverseIndex;

            const div = document.createElement('div');
            div.className = 'grid-item';
            div.title = 'Click to add to new collage';

            const img = document.createElement('img');
            img.src = imgBase64;

            div.appendChild(img);
            div.addEventListener('click', () => {
                stagingArray.push(imgBase64);
                renderStaging();
            });

            libraryContainer.appendChild(div);
        });
    }

    function renderStaging() {
        stagingContainer.innerHTML = '';
        if (stagingArray.length === 0) {
            stagingContainer.innerHTML = '<div class="empty-text">Click images from your library above to add them here.</div>';
            saveBtn.disabled = true;
            return;
        }

        saveBtn.disabled = false;

        stagingArray.forEach((imgBase64, index) => {
            const div = document.createElement('div');
            div.className = 'grid-item';
            div.title = 'Click to remove';

            const img = document.createElement('img');
            img.src = imgBase64;

            const overlay = document.createElement('div');
            overlay.className = 'remove-overlay';
            overlay.textContent = "Remove";

            div.appendChild(img);
            div.appendChild(overlay);

            div.addEventListener('click', () => {
                stagingArray.splice(index, 1);
                renderStaging();
            });

            stagingContainer.appendChild(div);
        });
    }

    function renderCollages() {
        collagesContainer.innerHTML = '';
        if (collages.length === 0) {
            collagesContainer.innerHTML = '<div class="empty-text">You don\'t have any saved collages yet.</div>';
            return;
        }

        collages.forEach((collageSet, index) => {
            const row = document.createElement('div');
            row.className = 'collage-row';

            const header = document.createElement('div');
            header.className = 'collage-row-header';

            const title = document.createElement('div');
            title.className = 'collage-row-title';
            title.textContent = `Collage Set ${index + 1} (${collageSet.length} images)`;

            const delBtn = document.createElement('button');
            delBtn.className = 'danger-btn';
            delBtn.textContent = 'Delete Set';
            delBtn.style.padding = '6px 12px';
            delBtn.addEventListener('click', async () => {
                if (confirm(`Remove Collage Set ${index + 1}?`)) {
                    collages.splice(index, 1);
                    await localforage.setItem('collages', collages);
                    renderCollages();
                }
            });

            header.appendChild(title);
            header.appendChild(delBtn);
            row.appendChild(header);

            const imagesDiv = document.createElement('div');
            imagesDiv.className = 'collage-images';
            collageSet.forEach(imgBase64 => {
                const img = document.createElement('img');
                img.src = imgBase64;
                imagesDiv.appendChild(img);
            });

            row.appendChild(imagesDiv);
            collagesContainer.appendChild(row);
        });
    }

    saveBtn.addEventListener('click', async () => {
        if (stagingArray.length === 0) return;

        showStatus("Saving collage...", "#4CAF50");
        saveBtn.disabled = true;

        // Push a copy of the staging array over to collages
        collages.push([...stagingArray]);

        try {
            await localforage.setItem('collages', collages);
            stagingArray = []; // Clear staging
            renderState();

            showStatus("Collage saved successfully! Open a new tab to see it.", "#4CAF50");
            setTimeout(() => { showStatus(""); saveBtn.disabled = false; }, 3000);
        } catch (e) {
            console.error(e);
            showStatus("Error saving collage.", "#ff4444");
            saveBtn.disabled = false;
        }
    });

    clearBtn.addEventListener('click', async () => {
        if (confirm("Are you sure you want to delete ALL saved collages? Your image library will be kept intact.")) {
            collages = [];
            await localforage.setItem('collages', collages);
            localStorage.setItem('collageIndex', 0); // Reset rotation to 0
            renderCollages();
            showStatus("All collages deleted.", "#ff4444");
            setTimeout(() => { showStatus(""); }, 3000);
        }
    });

    clearLibBtn.addEventListener('click', async () => {
        if (confirm("Are you sure you want to delete ALL uploaded images from your library? Existing collages will still contain copies of their images.")) {
            imageLibrary = [];
            stagingArray = [];
            await localforage.setItem('imageLibrary', imageLibrary);
            renderState();
            showStatus("Library cleared.", "#ff4444");
            setTimeout(() => { showStatus(""); }, 3000);
        }
    });

    function showStatus(text, color = "#4CAF50") {
        statusText.textContent = text;
        statusText.style.color = color;
    }
});
