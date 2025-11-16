// Dark Mode Functionality
function initDarkMode() {
    const darkModeToggle = document.getElementById('darkModeToggle');
    const darkModeState = localStorage.getItem('darkMode') === 'true';
    
    if (darkModeState) {
        document.body.classList.add('dark-mode');
    }
    
    if (darkModeToggle) {
        darkModeToggle.addEventListener('click', function() {
            document.body.classList.toggle('dark-mode');
            localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
        });
    }
}

// Copy Request ID to Clipboard
function copyRequestId(requestId) {
    navigator.clipboard.writeText(requestId).then(function() {
        const copyBtn = document.querySelector('.copy-request-id');
        if (copyBtn) {
            const originalText = copyBtn.innerHTML;
            copyBtn.innerHTML = '<i class="fas fa-check"></i> Copied!';
            copyBtn.style.background = '#28a745';
            
            setTimeout(() => {
                copyBtn.innerHTML = originalText;
                copyBtn.style.background = '#17a2b8';
            }, 2000);
        }
    }).catch(function(err) {
        console.error('Failed to copy: ', err);
        alert('Failed to copy to clipboard. Please manually copy the ID.');
    });
}

// Request ID Generator
function generateRequestId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `YU-${timestamp}-${random}`.toUpperCase();
}

// Request Management Functions
function getAllRequests() {
    return JSON.parse(localStorage.getItem('requests') || '[]');
}

function getRequestById(requestId) {
    const requests = getAllRequests();
    return requests.find(request => request.id === requestId);
}

function submitRequest(requestData) {
    const requests = getAllRequests();
    const requestId = generateRequestId();
    
    const newRequest = {
        id: requestId,
        name: requestData.name,
        itemName: requestData.itemName,
        description: requestData.description,
        location: requestData.location,
        date: requestData.date,
        email: requestData.email,
        status: 'pending',
        foundLocation: null,
        createdAt: new Date().toISOString(),
        fileData: requestData.fileData || null,
        fileName: requestData.fileName || null,
        fileType: requestData.fileType || null
    };
    
    requests.push(newRequest);
    localStorage.setItem('requests', JSON.stringify(requests));
    return requestId;
}

function updateRequestStatus(requestId, newStatus, foundLocation = null) {
    const requests = getAllRequests();
    const requestIndex = requests.findIndex(request => request.id === requestId);
    
    if (requestIndex !== -1) {
        requests[requestIndex].status = newStatus;
        if (foundLocation) {
            requests[requestIndex].foundLocation = foundLocation;
        }
        localStorage.setItem('requests', JSON.stringify(requests));
        return true;
    }
    return false;
}

// File Upload Functions
function initFileUpload() {
    const fileInput = document.getElementById('fileUpload');
    const fileNameDisplay = document.getElementById('fileName');
    
    if (fileInput && fileNameDisplay) {
        fileInput.addEventListener('change', function(e) {
            if (this.files && this.files[0]) {
                const file = this.files[0];
                fileNameDisplay.textContent = `Selected file: ${file.name}`;
                fileNameDisplay.classList.add('show');
            } else {
                fileNameDisplay.classList.remove('show');
            }
        });
    }
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
}

// Admin System
const ADMIN_CREDENTIALS = {
    username: "admin",
    password: "yuclaimed2024"
};

function isAdminLoggedIn() {
    return localStorage.getItem('adminLoggedIn') === 'true';
}

function adminLogin(username, password) {
    if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
        localStorage.setItem('adminLoggedIn', 'true');
        window.location.href = 'admin-dashboard.html';
        return true;
    }
    return false;
}

// Admin Dashboard Functions
function initAdminDashboard() {
    if (!isAdminLoggedIn()) {
        window.location.href = 'admin.html';
        return;
    }
    
    loadDashboardRequests();
    setupRequestInteractions();
    setupFoundLocationModal();
}

function setupFoundLocationModal() {
    const modal = document.getElementById('foundLocationModal');
    const closeBtn = modal.querySelector('.modal-close');
    const confirmBtn = document.getElementById('confirmFoundLocation');
    const cancelBtn = document.getElementById('cancelFoundLocation');
    
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });
    }
    
    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });
    }
    
    if (confirmBtn) {
        confirmBtn.addEventListener('click', () => {
            const locationSelect = document.getElementById('foundLocationSelect');
            const selectedLocation = locationSelect.value;
            const requestId = modal.getAttribute('data-request-id');
            
            if (selectedLocation && requestId) {
                if (updateRequestStatus(requestId, 'found', selectedLocation)) {
                    loadDashboardRequests();
                    const request = getRequestById(requestId);
                    if (request) {
                        loadRequestDetail(request);
                    }
                    modal.style.display = 'none';
                    // Reset the select
                    locationSelect.value = '';
                }
            } else {
                alert('Please select a location where the item was found.');
            }
        });
    }
    
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
}

function loadDashboardRequests() {
    const requests = getAllRequests();
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    
    const todayRequests = requests.filter(req => new Date(req.createdAt).toDateString() === today);
    const yesterdayRequests = requests.filter(req => new Date(req.createdAt).toDateString() === yesterday);
    
    document.getElementById('todayRequests').innerHTML = todayRequests.map(request => createRequestItem(request)).join('') || '<div class="request-item">No requests today</div>';
    document.getElementById('yesterdayRequests').innerHTML = yesterdayRequests.map(request => createRequestItem(request)).join('') || '<div class="request-item">No requests yesterday</div>';
    
    if (requests.length > 0) {
        loadRequestDetail(requests[0]);
        const firstRequest = document.querySelector('.request-item');
        if (firstRequest) {
            firstRequest.classList.add('active');
            
            if (window.innerWidth <= 768) {
                const controlSection = document.querySelector('.control-section');
                controlSection.classList.add('mobile-visible');
            }
        }
    }
}

function createRequestItem(request) {
    const statusClass = `status-${request.status}`;
    const formattedDate = new Date(request.date).toLocaleDateString('en-GB');
    
    return `
        <div class="request-item" data-request-id="${request.id}">
            <div class="request-main-info">
                <div class="request-name-item">
                    <span class="name">Name: ${request.name}</span>
                    <span class="item">Item: ${request.itemName}</span>
                </div>
                <span class="status-badge ${statusClass}">${request.status}</span>
            </div>
            <div class="request-date">Date Lost: ${formattedDate}</div>
            ${request.foundLocation ? `<div class="found-location">Found at: ${request.foundLocation}</div>` : ''}
        </div>
    `;
}

function loadRequestDetail(request) {
    const formattedRequestDate = new Date(request.createdAt).toLocaleDateString('en-GB');
    const formattedDateLost = new Date(request.date).toLocaleDateString('en-GB');
    
    document.getElementById('detailRequestDate').textContent = formattedRequestDate;
    document.getElementById('detailName').textContent = request.name;
    document.getElementById('detailStatus').textContent = request.status;
    document.getElementById('detailStatus').className = `status-badge status-${request.status}`;
    document.getElementById('detailItem').textContent = request.itemName;
    document.getElementById('detailDateLost').textContent = formattedDateLost;
    document.getElementById('detailEmail').textContent = request.email;
    document.getElementById('detailLastSeen').textContent = request.location;
    document.getElementById('detailDescription').textContent = request.description;
    
    // Show found location if available
    const foundLocationElement = document.getElementById('detailFoundLocation');
    if (foundLocationElement) {
        if (request.foundLocation) {
            foundLocationElement.innerHTML = `<strong>Collection Point:</strong> ${request.foundLocation}`;
            foundLocationElement.style.display = 'block';
        } else {
            foundLocationElement.style.display = 'none';
        }
    }
    
    // Update file view button
    const viewFileBtn = document.getElementById('viewUploadedFile');
    if (request.fileData) {
        viewFileBtn.innerHTML = '<i class="fas fa-file-image"></i> View Uploaded File';
        viewFileBtn.onclick = () => showFilePreview(request);
    } else {
        viewFileBtn.innerHTML = '<i class="fas fa-file"></i> No File Uploaded';
        viewFileBtn.onclick = () => alert('No file was uploaded with this request.');
    }
}

function setupRequestInteractions() {
    // Request item click handling
    document.addEventListener('click', function(e) {
        const requestItem = e.target.closest('.request-item');
        if (requestItem) {
            const requestId = requestItem.getAttribute('data-request-id');
            const request = getRequestById(requestId);
            
            if (request) {
                document.querySelectorAll('.request-item').forEach(item => {
                    item.classList.remove('active');
                });
                
                requestItem.classList.add('active');
                loadRequestDetail(request);
                
                if (window.innerWidth <= 768) {
                    const controlSection = document.querySelector('.control-section');
                    controlSection.classList.add('mobile-visible');
                    
                    setTimeout(() => {
                        controlSection.scrollIntoView({ 
                            behavior: 'smooth', 
                            block: 'start' 
                        });
                    }, 100);
                }
            }
        }
    });
    
    // Close detail panel on mobile
    const closeDetailBtn = document.getElementById('closeDetail');
    if (closeDetailBtn) {
        closeDetailBtn.addEventListener('click', function() {
            if (window.innerWidth <= 768) {
                const controlSection = document.querySelector('.control-section');
                controlSection.classList.remove('mobile-visible');
                document.querySelectorAll('.request-item').forEach(item => {
                    item.classList.remove('active');
                });
            }
        });
    }
    
    // Mark as Found button - now opens location modal
    document.getElementById('markAsFound')?.addEventListener('click', function() {
        const activeRequest = document.querySelector('.request-item.active');
        if (activeRequest) {
            const requestId = activeRequest.getAttribute('data-request-id');
            const modal = document.getElementById('foundLocationModal');
            modal.setAttribute('data-request-id', requestId);
            modal.style.display = 'flex';
        }
    });
    
    // Close Request button
    document.getElementById('closeRequest')?.addEventListener('click', function() {
        const activeRequest = document.querySelector('.request-item.active');
        if (activeRequest) {
            const requestId = activeRequest.getAttribute('data-request-id');
            if (updateRequestStatus(requestId, 'closed')) {
                loadDashboardRequests();
                const request = getRequestById(requestId);
                if (request) {
                    loadRequestDetail(request);
                }
            }
        }
    });
    
    // View Uploaded File button
    document.getElementById('viewUploadedFile')?.addEventListener('click', function() {
        const activeRequest = document.querySelector('.request-item.active');
        if (activeRequest) {
            const requestId = activeRequest.getAttribute('data-request-id');
            const request = getRequestById(requestId);
            if (request && request.fileData) {
                showFilePreview(request);
            } else {
                alert('No file was uploaded with this request.');
            }
        }
    });
}

function showFilePreview(request) {
    const modalOverlay = document.createElement('div');
    modalOverlay.className = 'file-modal-overlay';
    modalOverlay.innerHTML = `
        <div class="file-modal">
            <div class="modal-header">
                <h3>Uploaded File: ${request.fileName || 'File'}</h3>
                <button class="modal-close">&times;</button>
            </div>
            <div class="modal-content">
                ${request.fileType && request.fileType.startsWith('image/') 
                ? `<img src="${request.fileData}" alt="Uploaded file" class="file-preview-image">`
                : `<div class="non-image-file">
                    <i class="fas fa-file fa-4x"></i>
                    <p>This file type cannot be previewed</p>
                    <a href="${request.fileData}" download="${request.fileName}" class="btn">Download File</a>
                    </div>`
                }
            </div>
        </div>
    `;
    
    document.body.appendChild(modalOverlay);
    
    modalOverlay.querySelector('.modal-close').onclick = () => {
        document.body.removeChild(modalOverlay);
    };
    
    modalOverlay.onclick = (e) => {
        if (e.target === modalOverlay) {
            document.body.removeChild(modalOverlay);
        }
    };
}

function loadMoreRequests() {
    alert('Loading more requests...');
}

// Clear all data function (for testing)
function clearAllData() {
    localStorage.removeItem('requests');
    localStorage.removeItem('darkMode');
    localStorage.removeItem('adminLoggedIn');
    localStorage.removeItem('users');
    console.log('✅ All YU Claimed data cleared!');
    location.reload();
}

// Global function for user file preview
window.showFilePreviewUser = function(request) {
    const modalOverlay = document.createElement('div');
    modalOverlay.className = 'file-modal-overlay';
    modalOverlay.innerHTML = `
        <div class="file-modal">
            <div class="modal-header">
                <h3>Uploaded File: ${request.fileName || 'File'}</h3>
                <button class="modal-close">&times;</button>
            </div>
            <div class="modal-content">
                ${request.fileType && request.fileType.startsWith('image/') 
                ? `<img src="${request.fileData}" alt="Uploaded file" class="file-preview-image">`
                : `<div class="non-image-file">
                    <i class="fas fa-file fa-4x"></i>
                    <p>This file type cannot be previewed</p>
                    <a href="${request.fileData}" download="${request.fileName}" class="btn">Download File</a>
                    </div>`
                }
            </div>
        </div>
    `;
    
    document.body.appendChild(modalOverlay);
    
    modalOverlay.querySelector('.modal-close').onclick = () => {
        document.body.removeChild(modalOverlay);
    };
    
    modalOverlay.onclick = (e) => {
        if (e.target === modalOverlay) {
            document.body.removeChild(modalOverlay);
        }
    };
};

// Main Initialization
document.addEventListener('DOMContentLoaded', function() {
    initDarkMode();
    initFileUpload();
    
    // New Request Form
    const requestForm = document.getElementById('requestForm');
    if (requestForm) {
        requestForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            let fileData = null;
            let fileName = null;
            let fileType = null;
            
            const fileInput = document.getElementById('fileUpload');
            if (fileInput.files && fileInput.files[0]) {
                const file = fileInput.files[0];
                fileName = file.name;
                fileType = file.type;
                try {
                    fileData = await fileToBase64(file);
                } catch (error) {
                    console.error('Error converting file:', error);
                    alert('Error uploading file. Please try again.');
                    return;
                }
            }
            
            const formData = {
                name: document.getElementById('name').value,
                itemName: document.getElementById('itemName').value,
                description: document.getElementById('description').value,
                location: document.getElementById('location').value,
                date: document.getElementById('date').value,
                email: document.getElementById('email').value,
                fileData: fileData,
                fileName: fileName,
                fileType: fileType
            };
            
            const requestId = submitRequest(formData);
            
            if (requestId) {
                document.getElementById('requestIdDisplay').innerHTML = `
                    <h3>Request Submitted Successfully!</h3>
                    <p>Your request ID is:</p>
                    <div class="request-id">${requestId}</div>
                    <div style="margin: 15px 0;">
                        <button class="btn copy-request-id" onclick="copyRequestId('${requestId}')" style="background: #17a2b8;">
                            <i class="fas fa-copy"></i> Copy ID to Clipboard
                        </button>
                    </div>
                    <p>Please save this ID to check your request status later.</p>
                    <a href="request-status.html" class="btn">Check Status</a>
                `;
                document.getElementById('requestIdDisplay').style.display = 'block';
                requestForm.reset();
                document.getElementById('fileName').classList.remove('show');
            }
        });
    }
    
    // Request Status Check (for users)
    const statusForm = document.getElementById('statusForm');
    if (statusForm) {
        statusForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const requestId = document.getElementById('requestId').value.trim();
            
            if (!requestId) {
                alert('Please enter a request ID');
                return;
            }
            
            const request = getRequestById(requestId);
            const requestDetails = document.getElementById('requestDetails');
            
            if (request) {
                let fileSection = '';
                if (request.fileData) {
                    fileSection = `
                        <tr>
                            <th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Uploaded File:</th>
                            <td style="padding: 10px; border-bottom: 1px solid #ddd;">
                                <button class="btn-outline" onclick="showFilePreviewUser(${JSON.stringify(request).replace(/"/g, '&quot;')})">
                                    <i class="fas fa-file"></i> View Uploaded File
                                </button>
                            </td>
                        </tr>
                    `;
                }

                let collectionMessage = '';
                if (request.status === 'found' && request.foundLocation) {
                    collectionMessage = `
                        <div class="collection-message">
                            <h3 style="color: #28a745; text-align: center; margin: 20px 0;">
                                <i class="fas fa-check-circle"></i> Your item has been found!
                            </h3>
                            <div class="collection-instruction">
                                <p style="text-align: center; font-size: 1.2rem; font-weight: bold; color: #d69b61;">
                                    Please collect it from: ${request.foundLocation}
                                </p>
                            </div>
                        </div>
                    `;
                }
                
                requestDetails.innerHTML = `
                    ${collectionMessage}
                    <h3>Request Details</h3>
                    <table style="width: 100%; border-collapse: collapse;">
                        <tr><th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Request ID:</th><td style="padding: 10px; border-bottom: 1px solid #ddd;">${request.id}</td></tr>
                        <tr><th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Name:</th><td style="padding: 10px; border-bottom: 1px solid #ddd;">${request.name}</td></tr>
                        <tr><th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Item:</th><td style="padding: 10px; border-bottom: 1px solid #ddd;">${request.itemName}</td></tr>
                        <tr><th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Description:</th><td style="padding: 10px; border-bottom: 1px solid #ddd;">${request.description}</td></tr>
                        <tr><th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Location:</th><td style="padding: 10px; border-bottom: 1px solid #ddd;">${request.location}</td></tr>
                        <tr><th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Date Lost:</th><td style="padding: 10px; border-bottom: 1px solid #ddd;">${new Date(request.date).toLocaleDateString()}</td></tr>
                        ${fileSection}
                        <tr><th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Status:</th><td style="padding: 10px; border-bottom: 1px solid #ddd;"><span class="status-badge status-${request.status}">${request.status}</span></td></tr>
                        <tr><th style="text-align: left; padding: 10px;">Date Reported:</th><td style="padding: 10px;">${new Date(request.createdAt).toLocaleDateString()}</td></tr>
                    </table>
                `;
                requestDetails.style.display = 'block';
            } else {
                requestDetails.innerHTML = `
                    <div style="text-align: center; padding: 20px;">
                        <h3>Request Not Found</h3>
                        <p>No request found with ID: ${requestId}</p>
                    </div>
                `;
                requestDetails.style.display = 'block';
            }
        });
    }
    
    // Admin Login
    const adminLoginForm = document.getElementById('adminLoginForm');
    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const username = document.getElementById('adminUsername').value;
            const password = document.getElementById('adminPassword').value;
            adminLogin(username, password);
        });
    }
    
    // Admin Dashboard
    if (window.location.pathname.includes('admin-dashboard.html')) {
        initAdminDashboard();
    }
    
    // Mobile Nav Active State
    const currentPage = window.location.pathname.split('/').pop();
    document.querySelectorAll('.mobile-nav a').forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });
    
    // Make functions globally available for console use
    window.clearAllData = clearAllData;
    window.copyRequestId = copyRequestId;
});