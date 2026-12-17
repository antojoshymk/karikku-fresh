document.addEventListener('DOMContentLoaded', () => {
    const startButton = document.querySelector('.start-scanning-btn');
    
    // Add ripple effect on click
    startButton.addEventListener('click', function(e) {
        const ripple = document.createElement('div');
        ripple.className = 'ripple';
        
        // Position the ripple at the click location
        const rect = this.getBoundingClientRect();
        ripple.style.left = e.clientX - rect.left + 'px';
        ripple.style.top = e.clientY - rect.top + 'px';
        
        this.appendChild(ripple);
        
        // Remove ripple after animation
        setTimeout(() => ripple.remove(), 1000);
    });
    
    // Add hover sound effect
    startButton.addEventListener('mouseenter', () => {
        const audio = new Audio('data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU');
        audio.play().catch(() => {}); // Ignore errors if sound is blocked
    });
    
    // Add magnetic effect
    startButton.addEventListener('mousemove', (e) => {
        const rect = startButton.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        
        startButton.style.transform = `translate(${x * 0.1}px, ${y * 0.1}px)`;
    });
    
    startButton.addEventListener('mouseleave', () => {
        startButton.style.transform = 'translate(0, 0)';
    });
}); 
document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const previewSection = document.getElementById('previewSection');
    const previewImage = document.getElementById('previewImage');
    const scanBtn = document.getElementById('scanBtn');
    const cancelBtn = document.getElementById('cancelBtn');
    const loadingOverlay = document.getElementById('loadingOverlay');

    // Drag and drop handlers
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '#2980b9';
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.style.borderColor = '#3498db';
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '#3498db';
        const file = e.dataTransfer.files[0];
        handleFile(file);
    });

    // File input handler
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        handleFile(file);
    });

    // Handle selected file
    function handleFile(file) {
        if (!file || !file.type.startsWith('image/')) {
            alert('Please select a valid image file');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            previewImage.src = e.target.result;
            previewSection.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }

    // Scan button handler
    scanBtn.addEventListener('click', async () => {
        const file = fileInput.files[0];
        if (!file) return;

        loadingOverlay.style.display = 'flex';
        const formData = new FormData();
        formData.append('image', file);

        try {
const response = await fetch('http://localhost:5000/api/ocr', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error('Network response was not ok');
            }

            const data = await response.json();
            
            // Store the results in localStorage
localStorage.setItem('analysisResult', JSON.stringify(data));
            
            // Redirect to results page
            window.location.href = 'results.html';
        } catch (error) {
            console.error('Error:', error);
            alert('Error processing image. Please try again.');
        } finally {
            loadingOverlay.style.display = 'none';
        }
    });

    // Cancel button handler
    cancelBtn.addEventListener('click', () => {
        previewSection.style.display = 'none';
        fileInput.value = '';
    });
}); 