document.addEventListener('DOMContentLoaded', () => {
    const uploadArea = document.getElementById('uploadArea');
    const cameraArea = document.getElementById('cameraArea');
    const previewSection = document.getElementById('previewSection');
    const previewImage = document.getElementById('previewImage');
    const retakeButton = document.getElementById('retakeButton');
    const analyzeButton = document.getElementById('analyzeButton');
    const loadingOverlay = document.getElementById('loadingOverlay');
    const cameraOption = document.getElementById('cameraOption');
    const uploadOption = document.getElementById('uploadOption');
    const fileInput = document.getElementById('fileInput');
    const camera = document.getElementById('camera');
    const switchCameraButton = document.getElementById('switchCamera');
    const captureButton = document.getElementById('captureButton');
    const uploadOptions = document.getElementById('mainOptions');

    let stream = null;
    let facingMode = 'environment';
    let currentImage = null;

    // ---- Upload Option ----
    uploadOption.addEventListener('click', () => {
        uploadOptions.style.display = 'none';
        uploadArea.style.display = 'block';
        cameraArea.style.display = 'none';
        previewSection.style.display = 'none';
    });

    // ---- Camera Option ----
    cameraOption.addEventListener('click', async () => {
        uploadOptions.style.display = 'none';
        uploadArea.style.display = 'none';
        cameraArea.style.display = 'block';
        previewSection.style.display = 'none';

        try {
            stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode }
            });
            camera.srcObject = stream;
        } catch (err) {
            alert('Error accessing camera.');
            uploadOptions.style.display = 'grid';
            cameraArea.style.display = 'none';
        }
    });

    // ---- Switch Camera ----
    switchCameraButton.addEventListener('click', async () => {
        if (stream) stream.getTracks().forEach(t => t.stop());
        facingMode = facingMode === 'environment' ? 'user' : 'environment';

        try {
            stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode }
            });
            camera.srcObject = stream;
        } catch (err) {
            alert('Error switching camera.');
        }
    });

    // ---- Capture Photo ----
    captureButton.addEventListener('click', () => {
        const canvas = document.createElement('canvas');
        canvas.width = camera.videoWidth;
        canvas.height = camera.videoHeight;
        canvas.getContext('2d').drawImage(camera, 0, 0);

        currentImage = canvas.toDataURL('image/jpeg');
        previewImage.src = currentImage;

        previewSection.style.display = 'block';
        cameraArea.style.display = 'none';
    });

    // ---- Drag & Drop ----
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) handleFile(file);
    });

    // ---- File Input ----
    fileInput.addEventListener('change', () => {
        const file = fileInput.files[0];
        if (file) handleFile(file);
    });

    // ---- Handle File ----
    function handleFile(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            currentImage = e.target.result;
            previewImage.src = currentImage;

            previewSection.style.display = 'block';
            uploadArea.style.display = 'none';
        };
        reader.readAsDataURL(file);
    }

    // ---- Retake ----
    retakeButton.addEventListener('click', () => {
        previewSection.style.display = 'none';
        uploadOptions.style.display = 'grid';

        fileInput.value = '';
        previewImage.src = '';
        currentImage = null;

        if (stream) stream.getTracks().forEach(t => t.stop());
    });

    // ============================================================
    //            FIXED ANALYZE BUTTON (JSON ERROR SOLVED)
    // ============================================================
    analyzeButton.addEventListener('click', async () => {
        if (!currentImage) {
            alert('Please upload or capture an image first.');
            return;
        }

        loadingOverlay.style.display = 'flex';

        try {
            // Convert Base64 → Blob
            const res = await fetch(currentImage);
            const blob = await res.blob();

            const formData = new FormData();
            formData.append('image', blob, 'captured.jpg');

            // STEP 1: SEND IMAGE TO OCR
            const ocrResponse = await fetch('http://localhost:5000/api/ocr', {
                method: 'POST',
                body: formData
            });

            if (!ocrResponse.ok) {
                throw new Error('OCR request failed');
            }

            const ocrData = await ocrResponse.json();

            if (!ocrData.ocrText) {
                alert("OCR failed to extract text.");
                loadingOverlay.style.display = 'none';
                return;
            }

            // STEP 2: SEND OCR TEXT TO GROQ ANALYSIS
            const analysisResponse = await fetch('http://localhost:5000/api/analyze', {
                method: 'POST',
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: ocrData.ocrText })
            });

            if (!analysisResponse.ok) {
                throw new Error('Analysis request failed');
            }

            const analysisData = await analysisResponse.json();

            // SAVE & GO TO RESULTS PAGE
            localStorage.setItem('analysisResult', JSON.stringify({
                ocrText: ocrData.ocrText,
                analysis: analysisData.analysis
            }));

            window.location.href = 'results.html';

        } catch (err) {
            console.error('Scan error:', err);
            alert(`Error: ${err.message || 'Failed to process image. Please try again.'}`);
        } finally {
            loadingOverlay.style.display = 'none';
        }
    });

    // ---- Stop Camera on Exit ----
    window.addEventListener('beforeunload', () => {
        if (stream) stream.getTracks().forEach(t => t.stop());
    });
});
