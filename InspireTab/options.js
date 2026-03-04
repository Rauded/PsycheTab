document.addEventListener("DOMContentLoaded", async () => {
    const imageUpload = document.getElementById('imageUpload');
    const dropZone = document.getElementById('drop-zone');
    const libraryContainer = document.getElementById('library-container');
    const canvas = document.getElementById('collage-canvas');
    const collagesContainer = document.getElementById('collages-container');
    const saveBtn = document.getElementById('saveCollage');
    const autoBtn = document.getElementById('autoArrange');
    const statusText = document.getElementById('status');
    const clearBtn = document.getElementById('clearCollages');
    const clearLibBtn = document.getElementById('clearLibrary');
    const clearCanvasBtn = document.getElementById('clearCanvas');
    const canvasEmptyText = document.getElementById('canvas-empty');
    const rotationFreq = document.getElementById('rotationFreq');

    // Hover preview setup
    const hoverPreview = document.getElementById('hoverPreview');
    const hoverPreviewImg = document.getElementById('hoverPreviewImg');

    document.addEventListener('mousemove', (e) => {
        if (hoverPreview.style.display === 'block') {
            const xOffset = 20;
            const yOffset = 20;
            // Prevent preview going off-screen
            let left = e.clientX + xOffset;
            let top = e.clientY + yOffset;

            const previewRect = hoverPreview.getBoundingClientRect();
            if (left + previewRect.width > window.innerWidth) left = window.innerWidth - previewRect.width - 10;
            if (top + previewRect.height > window.innerHeight) top = window.innerHeight - previewRect.height - 10;

            hoverPreview.style.left = `${left}px`;
            hoverPreview.style.top = `${top}px`;
        }
    });

    let imageLibrary = []; // Array of base64
    let collages = []; // Array of arrays of element metadata
    let canvasElements = []; // Array of { id, src, x, y, w, h, z, r }
    let highestZ = 10;

    // Close context menu on any click
    document.addEventListener('click', () => {
        const existing = document.getElementById('canvas-context-menu');
        if (existing) existing.remove();
    });

    // Setting logic
    rotationFreq.value = localStorage.getItem('rotationFreq') || 'tab';
    rotationFreq.addEventListener('change', (e) => {
        localStorage.setItem('rotationFreq', e.target.value);
        showStatus("Rotation frequency updated.", "#50e3c2");
        setTimeout(() => showStatus(""), 2000);
    });

    // Load data
    try {
        imageLibrary = await localforage.getItem('imageLibrary') || [];
        const storedCollages = await localforage.getItem('collages') || [];

        // Handle migration from flat list to layouts
        let needsMigration = false;
        try {
            if (storedCollages.length > 0 && Array.isArray(storedCollages)) {
                if (typeof storedCollages[0] === 'string' || (Array.isArray(storedCollages[0]) && typeof storedCollages[0][0] === 'string')) {
                    needsMigration = true;
                } else if (Array.isArray(storedCollages[0])) {
                    // Update layout array to object structure
                    const migrated = storedCollages.map((layoutArr, i) => ({
                        id: Date.now() + i.toString(),
                        name: `Background ${i + 1}`,
                        layout: layoutArr
                    }));
                    collages = migrated;
                    await localforage.setItem('collages', collages);
                } else {
                    collages = storedCollages; // Already fully upgraded
                }
            }
        } catch (e) { }

        if (needsMigration) {
            console.warn("Old layout format detected. Wiping collages to switch to seamless layout format.");
            await localforage.setItem('collages', []);
            collages = [];
        }

        renderState();
    } catch (e) {
        console.error("Error loading data", e);
        showStatus("Error loading saved data.", "#ff4444");
    }

    // Drag & Drop
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(ev => dropZone.addEventListener(ev, preventDefaults, false));
    function preventDefaults(e) { e.preventDefault(); e.stopPropagation(); }
    ['dragenter', 'dragover'].forEach(ev => dropZone.addEventListener(ev, () => dropZone.classList.add('dragover'), false));
    ['dragleave', 'drop'].forEach(ev => dropZone.addEventListener(ev, () => dropZone.classList.remove('dragover'), false));
    dropZone.addEventListener('drop', (e) => handleFiles(e.dataTransfer.files));
    imageUpload.addEventListener('change', (e) => handleFiles(e.target.files));

    async function handleFiles(files) {
        if (!files || files.length === 0) return;
        const validFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
        if (validFiles.length === 0) return showStatus("Please drop valid image files.", "#ff4444");

        showStatus("Processing...", "#888888");
        try {
            const results = await Promise.all(validFiles.map(file => new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = e => resolve(e.target.result);
                reader.onerror = reject;
                reader.readAsDataURL(file);
            })));

            results.forEach(img => {
                if (!imageLibrary.includes(img)) imageLibrary.push(img);
            });
            await localforage.setItem('imageLibrary', imageLibrary);
            showStatus("Images uploaded.", "#50e3c2");
            setTimeout(() => showStatus(""), 3000);
            renderLibrary();
        } catch (e) {
            showStatus("Upload error", "#ff4444");
        }
    }

    function renderState() {
        renderLibrary();
        renderCanvas();
        renderCollages();
    }

    function renderLibrary() {
        libraryContainer.innerHTML = '';
        if (imageLibrary.length === 0) {
            libraryContainer.innerHTML = '<div class="empty-text" style="position:static; transform:none; padding:10px;">No images in library.</div>';
            return;
        }

        [...imageLibrary].reverse().forEach((imgBase64, index) => {
            const div = document.createElement('div');
            div.className = 'grid-item';

            const img = document.createElement('img');
            img.src = imgBase64;

            // Individual Delete Button
            const delLibBtn = document.createElement('div');
            delLibBtn.className = 'delete-img-btn';
            delLibBtn.innerHTML = '🗑️';
            delLibBtn.title = 'Delete from Library';
            delLibBtn.onclick = async (e) => {
                e.stopPropagation();
                if (confirm("Delete this image from library?")) {
                    imageLibrary.splice(imageLibrary.length - 1 - index, 1); // Adjust index for reversed array
                    await localforage.setItem('imageLibrary', imageLibrary);

                    // If it is also in canvas, remove it there too functionally
                    canvasElements = canvasElements.filter(el => el.src !== imgBase64);

                    renderState();
                }
            };

            div.appendChild(img);
            div.appendChild(delLibBtn);

            // Hover logic
            div.addEventListener('mouseenter', () => {
                hoverPreviewImg.src = imgBase64;
                hoverPreview.style.display = 'block';
            });
            div.addEventListener('mouseleave', () => {
                hoverPreview.style.display = 'none';
                hoverPreviewImg.src = '';
            });

            div.addEventListener('click', () => addImageToCanvas(imgBase64));

            libraryContainer.appendChild(div);
        });
    }

    function addImageToCanvas(src) {
        // Find natural aspect ratio to drop at a reasonable size
        const imgObj = new Image();
        imgObj.src = src;
        imgObj.onload = () => {
            const aspect = imgObj.naturalHeight / imgObj.naturalWidth;
            const w = 30; // 30% of canvas width by default
            const h = w * aspect * (canvas.clientWidth / canvas.clientHeight); // correct % height maintaining ratio

            canvasElements.push({
                id: Date.now() + Math.random().toString(),
                src: src,
                x: 50 - w / 2,
                y: 50 - h / 2,
                w: w,
                h: h,
                z: ++highestZ,
                r: 0
            });
            renderCanvas();
        };
    }

    function renderCanvas() {
        // Clear all except the empty text
        Array.from(canvas.children).forEach(c => {
            if (c.id !== 'canvas-empty') {
                canvas.removeChild(c);
            }
        });

        if (canvasElements.length === 0) {
            canvasEmptyText.style.display = 'block';
            saveBtn.disabled = true;
            return;
        }

        canvasEmptyText.style.display = 'none';
        saveBtn.disabled = false;

        canvasElements.forEach(el => {
            if (el.r === undefined) el.r = 0; // migration for old elements

            const wrapper = document.createElement('div');
            wrapper.className = 'canvas-element';
            wrapper.style.left = `${el.x}%`;
            wrapper.style.top = `${el.y}%`;
            wrapper.style.width = `${el.w}%`;
            wrapper.style.height = `${el.h}%`;
            wrapper.style.zIndex = el.z;
            if (el.r) wrapper.style.transform = `rotate(${el.r}deg)`;

            const img = document.createElement('img');
            img.src = el.src;

            const removeBtn = document.createElement('div');
            removeBtn.className = 'element-remove';
            removeBtn.innerHTML = '×';
            removeBtn.onclick = (e) => {
                e.stopPropagation();
                canvasElements = canvasElements.filter(c => c.id !== el.id);
                renderCanvas();
            };

            const resizeHandle = document.createElement('div');
            resizeHandle.className = 'resize-handle';

            const rotateHandle = document.createElement('div');
            rotateHandle.className = 'rotate-handle';
            rotateHandle.innerHTML = '↻';

            wrapper.appendChild(img);
            wrapper.appendChild(removeBtn);
            wrapper.appendChild(resizeHandle);
            wrapper.appendChild(rotateHandle);
            canvas.appendChild(wrapper);

            // Right-click context menu for layer ordering
            wrapper.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                e.stopPropagation();

                // Remove any existing menu
                const old = document.getElementById('canvas-context-menu');
                if (old) old.remove();

                const menu = document.createElement('div');
                menu.id = 'canvas-context-menu';
                menu.className = 'context-menu';
                menu.style.left = `${e.clientX}px`;
                menu.style.top = `${e.clientY}px`;

                const moveUp = document.createElement('div');
                moveUp.className = 'context-menu-item';
                moveUp.textContent = 'Move Forward';
                moveUp.onclick = () => {
                    el.z = ++highestZ;
                    menu.remove();
                    renderCanvas();
                };

                const moveDown = document.createElement('div');
                moveDown.className = 'context-menu-item';
                moveDown.textContent = 'Move Backward';
                moveDown.onclick = () => {
                    // Find the lowest z and go one below it
                    const minZ = Math.min(...canvasElements.map(c => c.z));
                    el.z = minZ - 1;
                    menu.remove();
                    renderCanvas();
                };

                menu.appendChild(moveUp);
                menu.appendChild(moveDown);
                document.body.appendChild(menu);
            });

            // Interaction logic
            let isDragging = false;
            let isResizing = false;

            wrapper.addEventListener('mousedown', (e) => {
                if (e.target === resizeHandle || e.target === removeBtn || e.target === rotateHandle) return;
                e.preventDefault();
                isDragging = true;

                // Bring to front
                el.z = ++highestZ;
                wrapper.style.zIndex = el.z;

                const startX = e.clientX;
                const startY = e.clientY;
                const startLeft = el.x;
                const startTop = el.y;
                const rect = canvas.getBoundingClientRect();

                const onMouseMove = (moveEvent) => {
                    if (!isDragging) return;
                    const dx = moveEvent.clientX - startX;
                    const dy = moveEvent.clientY - startY;
                    el.x = startLeft + (dx / rect.width) * 100;
                    el.y = startTop + (dy / rect.height) * 100;
                    wrapper.style.left = `${el.x}%`;
                    wrapper.style.top = `${el.y}%`;
                };

                const onMouseUp = () => {
                    isDragging = false;
                    document.removeEventListener('mousemove', onMouseMove);
                    document.removeEventListener('mouseup', onMouseUp);
                };
                document.addEventListener('mousemove', onMouseMove);
                document.addEventListener('mouseup', onMouseUp);
            });

            resizeHandle.addEventListener('mousedown', (e) => {
                e.preventDefault();
                e.stopPropagation();
                isResizing = true;

                el.z = ++highestZ;
                wrapper.style.zIndex = el.z;

                const startX = e.clientX;
                const startY = e.clientY;
                const startWidth = el.w;
                const startHeight = el.h;
                const rect = canvas.getBoundingClientRect();

                const onMouseMove = (moveEvent) => {
                    if (!isResizing) return;
                    const dx = moveEvent.clientX - startX;
                    const dy = moveEvent.clientY - startY;
                    el.w = Math.max(2, startWidth + (dx / rect.width) * 100);
                    el.h = Math.max(2, startHeight + (dy / rect.height) * 100);
                    wrapper.style.width = `${el.w}%`;
                    wrapper.style.height = `${el.h}%`;
                };

                const onMouseUp = () => {
                    isResizing = false;
                    document.removeEventListener('mousemove', onMouseMove);
                    document.removeEventListener('mouseup', onMouseUp);
                };
                document.addEventListener('mousemove', onMouseMove);
                document.addEventListener('mouseup', onMouseUp);
            });

            // Rotate handle drag
            rotateHandle.addEventListener('mousedown', (e) => {
                e.preventDefault();
                e.stopPropagation();

                const rect = wrapper.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;
                const startAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX);
                const startRotation = el.r || 0;

                const onMouseMove = (moveEvent) => {
                    const currentAngle = Math.atan2(moveEvent.clientY - centerY, moveEvent.clientX - centerX);
                    let delta = (currentAngle - startAngle) * (180 / Math.PI);
                    el.r = startRotation + delta;
                    wrapper.style.transform = `rotate(${el.r}deg)`;
                };

                const onMouseUp = () => {
                    document.removeEventListener('mousemove', onMouseMove);
                    document.removeEventListener('mouseup', onMouseUp);
                };
                document.addEventListener('mousemove', onMouseMove);
                document.addEventListener('mouseup', onMouseUp);
            });
        });
    }

    function renderCollages() {
        collagesContainer.innerHTML = '';
        if (collages.length === 0) {
            collagesContainer.innerHTML = '<div class="empty-text" style="position:static; transform:none;">You don\'t have any saved backgrounds yet.</div>';
            return;
        }

        collages.forEach((collageObj, index) => {
            const row = document.createElement('div');
            row.className = 'collage-row';

            const header = document.createElement('div');
            header.className = 'collage-row-header';

            const title = document.createElement('div');
            title.className = 'collage-row-title';
            const numItems = collageObj.layout ? collageObj.layout.length : collageObj.length; // Migration fallback
            title.textContent = `${collageObj.name || ('Background ' + (index + 1))} (${numItems} items)`;

            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'collage-row-actions';

            const renameBtn = document.createElement('button');
            renameBtn.className = 'btn-secondary btn-sm';
            renameBtn.textContent = 'Rename';
            renameBtn.onclick = async () => {
                const newName = prompt("Enter a new name for this background:", collageObj.name);
                if (newName && newName.trim() !== '') {
                    collageObj.name = newName.trim();
                    await localforage.setItem('collages', collages);
                    renderCollages();
                }
            };

            const delBtn = document.createElement('button');
            delBtn.className = 'danger-btn btn-sm';
            delBtn.textContent = 'Delete';
            delBtn.onclick = async () => {
                if (confirm(`Remove ${collageObj.name || ('Background ' + (index + 1))}?`)) {
                    collages.splice(index, 1);
                    await localforage.setItem('collages', collages);
                    renderCollages();
                }
            };

            actionsDiv.appendChild(renameBtn);
            actionsDiv.appendChild(delBtn);
            header.appendChild(title);
            header.appendChild(actionsDiv);
            row.appendChild(header);

            // Build a mini-preview
            const miniPreview = document.createElement('div');
            miniPreview.className = 'preview-mini-canvas';

            const layoutData = collageObj.layout || collageObj;
            layoutData.forEach(el => {
                const img = document.createElement('img');
                img.src = el.src;
                img.style.left = `${el.x}%`;
                img.style.top = `${el.y}%`;
                img.style.width = `${el.w}%`;
                img.style.height = `${el.h}%`;
                img.style.zIndex = el.z || 1;
                if (el.r) img.style.transform = `rotate(${el.r}deg)`;
                miniPreview.appendChild(img);
            });

            row.appendChild(miniPreview);
            collagesContainer.appendChild(row);
        });
    }

    autoBtn.addEventListener('click', async () => {
        if (canvasElements.length === 0) return;

        showStatus("Calculating seamless layout...", "#888888");

        // 1. Get natural dimensions for all current canvas elements
        const imagesData = await Promise.all(canvasElements.map(el => {
            return new Promise(resolve => {
                const img = new Image();
                img.onload = () => resolve({ id: el.id, w: img.naturalWidth, h: img.naturalHeight, aspect: img.naturalWidth / img.naturalHeight });
                img.src = el.src;
            });
        }));

        // 2. Justified Layout constraints
        const containerAspect = canvas.clientWidth / canvas.clientHeight; // Usually 16:9 = ~1.777
        const targetRowHeightPct = 33.33; // Aim for roughly 3 rows initially (33.33% of canvas height)

        let rows = [];
        let currentRow = [];
        let currentWidthPct = 0;

        // 3. Build rows
        imagesData.forEach(imgData => {
            // How wide is this image as a percentage of the canvas, if its height is targetRowHeightPct?
            // width% = height% * image_aspect / container_aspect
            const scaledWidthPct = targetRowHeightPct * imgData.aspect / containerAspect;

            currentRow.push({ ...imgData, initialW: scaledWidthPct });
            currentWidthPct += scaledWidthPct;

            // If row is full (or overfilled), flush it
            if (currentWidthPct >= 100) {
                rows.push({ items: currentRow, totalWidth: currentWidthPct });
                currentRow = [];
                currentWidthPct = 0;
            }
        });

        // Push remaining items as a row
        if (currentRow.length > 0) {
            rows.push({ items: currentRow, totalWidth: currentWidthPct });
        }

        // 4. Scale rows to exactly 100% width and assign final coordinates
        let currentTopPct = 0;

        rows.forEach((row, rowIndex) => {
            // Scale factor to make the row exactly 100% wide
            // For the last row, if it's not full, we could upscale it (which might look huge) 
            // or just leave it aligned left. We will justify it to maintain the seamless block look.
            let scale = 100 / row.totalWidth;

            // If it's the very last row and it's less than 50% full, don't brutally stretch it
            if (rowIndex === rows.length - 1 && row.totalWidth < 50) {
                scale = 1.0;
            }

            const rowHeightPct = targetRowHeightPct * scale;
            let currentLeftPct = 0;

            row.items.forEach(item => {
                const finalWidthPct = item.initialW * scale;

                // Update the canvasElements array directly
                const el = canvasElements.find(e => e.id === item.id);
                if (el) {
                    el.x = currentLeftPct;
                    el.y = currentTopPct;
                    el.w = finalWidthPct;
                    el.h = rowHeightPct;
                }

                currentLeftPct += finalWidthPct;
            });

            currentTopPct += rowHeightPct;
        });

        // Add a nice CSS transition effect briefly for the snap
        canvas.style.transition = 'all 0.3s ease';
        renderCanvas();
        setTimeout(() => canvas.style.transition = '', 300);

        showStatus("Layout optimized!", "#50e3c2");
        setTimeout(() => showStatus(""), 2000);
    });

    saveBtn.addEventListener('click', async () => {
        if (canvasElements.length === 0) return;

        showStatus("Saving...", "#50e3c2");
        saveBtn.disabled = true;

        // Deep clone current layout
        const layoutCopy = canvasElements.map(el => ({ ...el }));
        collages.push({
            id: Date.now() + Math.random().toString(),
            name: `Background ${collages.length + 1}`,
            layout: layoutCopy
        });

        try {
            await localforage.setItem('collages', collages);
            showStatus("Layout saved! Open new tab to view.", "#50e3c2");
            renderCollages();
            setTimeout(() => { showStatus(""); saveBtn.disabled = false; }, 3000);

            // Optionally clear canvas? We'll leave it in case they want to adjust and save variants.
        } catch (e) {
            console.error(e);
            showStatus("Error saving canvas.", "#ff4444");
            saveBtn.disabled = false;
        }
    });

    clearCanvasBtn.addEventListener('click', () => {
        if (canvasElements.length > 0 && confirm("Clear the canvas? Unsaved changes will be lost.")) {
            canvasElements = [];
            renderCanvas();
            showStatus("Canvas cleared.", "#888888");
            setTimeout(() => showStatus(""), 2000);
        }
    });

    clearBtn.addEventListener('click', async () => {
        if (confirm("Delete all saved backgrounds?")) {
            collages = [];
            await localforage.setItem('collages', collages);
            localStorage.setItem('collageIndex', 0);
            renderCollages();
        }
    });

    clearLibBtn.addEventListener('click', async () => {
        if (confirm("Delete all uploaded images from library? Your saved backgrounds will NOT be affected.")) {
            imageLibrary = [];
            await localforage.setItem('imageLibrary', imageLibrary);
            renderLibrary();
        }
    });

    // Ko-fi donate button
    document.getElementById("donateBtn").addEventListener("click", () => {
        chrome.tabs.create({ url: "https://ko-fi.com/rauded" });
    });

    function showStatus(t, c) {
        statusText.textContent = t;
        statusText.style.color = c;
    }
});
