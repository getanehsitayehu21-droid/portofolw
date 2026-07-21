document.addEventListener('DOMContentLoaded', () => {
  const year = document.getElementById('year');
  if (year) {
    year.textContent = new Date().getFullYear();
  }

  const password = '1507';
  const dbName = 'portfolioDocumentsDB';
  const storeName = 'documents';
  const activeObjectUrls = {};
  const documentTypes = {
    resume: {
      label: 'CV / Resume',
      viewId: 'resume-view',
      downloadId: 'resume-download',
      heroId: 'download-resume',
      fallbackHref: 'assets/resume.pdf',
      fallbackDownload: 'Getaneh_Sintayehu_Fikiru_CV.pdf',
    },
    certificate: {
      label: 'Certificate',
      viewId: 'certificate-view',
      downloadId: 'certificate-download',
      fallbackHref: 'assets/certificate.pdf',
      fallbackDownload: 'Getaneh_Sintayehu_Fikiru_Certificate.pdf',
    },
    support: {
      label: 'Supporting Documents',
      viewId: 'support-view',
      downloadId: 'support-download',
      fallbackHref: 'assets/document.pdf',
      fallbackDownload: 'Getaneh_Sintayehu_Fikiru_Supporting_Documents.pdf',
    },
  };

  const uploadButton = document.getElementById('upload-documents');
  const uploadInput = document.getElementById('document-upload-input');
  const documentTypeSelect = document.getElementById('document-type-select');
  const uploadStatus = document.getElementById('upload-status');

  if (uploadButton && uploadInput) {
    uploadButton.addEventListener('click', () => {
      const enteredPassword = window.prompt('Enter upload password');
      if (enteredPassword === null) {
        return;
      }

      if (String(enteredPassword).trim() !== password) {
        window.alert('Incorrect password. Please enter 1507.');
        return;
      }

      if (uploadStatus) {
        uploadStatus.textContent = 'Password accepted. Please choose a file.';
      }

      const selectedType = documentTypeSelect ? documentTypeSelect.value : 'support';
      uploadInput.dataset.docType = selectedType;
      uploadInput.value = '';

      if (uploadStatus) {
        uploadStatus.textContent = 'Password accepted. Please choose a file from the chooser below.';
      }
    });

    uploadInput.addEventListener('change', async () => {
      const file = uploadInput.files && uploadInput.files[0];
      const type = uploadInput.dataset.docType || 'support';

      if (!file) {
        return;
      }

      if (!isAllowedFile(file)) {
        window.alert('File is too large or invalid. Please choose a file under 50MB.');
        return;
      }

      try {
        await saveDocument(type, file);
        await updateDocumentLinks();
        if (uploadStatus) {
          uploadStatus.textContent = `${file.name} uploaded for ${documentTypes[type].label}.`;
        }
        window.alert('File uploaded successfully.');
      } catch (error) {
        console.error('File upload failed:', error);
        window.alert('The file could not be uploaded. Please try again.');
      }
    });
  }

  window.addEventListener('beforeunload', revokeAllObjectUrls);
  updateDocumentLinks().catch((error) => {
    console.error('Unable to load uploaded documents:', error);
  });

  // accept many file types (images, pdf, docx, txt, etc.), but limit size to 50MB
  function isAllowedFile(file) {
    if (!file) return false;
    const maxBytes = 50 * 1024 * 1024; // 50 MB
    if (file.size && file.size > maxBytes) return false;
    return true;
  }

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(dbName, 1);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: 'type' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function saveDocument(type, file) {
    return new Promise(async (resolve, reject) => {
      try {
        const db = await openDatabase();
        const transaction = db.transaction(storeName, 'readwrite');
        const store = transaction.objectStore(storeName);

        // Read file into ArrayBuffer before storing — more reliable across browsers
        const arrayBuffer = await file.arrayBuffer();
        const record = {
          type,
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
          arrayBuffer,
        };

        const request = store.put(record);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    });
  }

  function loadDocuments() {
    return new Promise(async (resolve, reject) => {
      try {
        const db = await openDatabase();
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        const request = store.getAll();

        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    });
  }

  function createObjectUrl(blob, type) {
    revokeObjectUrl(type);
    const objectUrl = URL.createObjectURL(blob);
    activeObjectUrls[type] = objectUrl;
    return objectUrl;
  }

  function revokeObjectUrl(type) {
    if (activeObjectUrls[type]) {
      URL.revokeObjectURL(activeObjectUrls[type]);
      delete activeObjectUrls[type];
    }
  }

  function revokeAllObjectUrls() {
    Object.keys(activeObjectUrls).forEach((type) => {
    Object.keys(activeObjectUrls).forEach(type => {
      URL.revokeObjectURL(activeObjectUrls[type]);
      delete activeObjectUrls[type];
    });
    Object.keys(activeObjectUrls).forEach((type) => delete activeObjectUrls[type]);
  }

  async function updateDocumentLinks() {
    const documents = await loadDocuments();

    Object.entries(documentTypes).forEach(([type, config]) => {
      const documentData = documents.find((item) => item.type === type);
      const viewLink = document.getElementById(config.viewId);
      const downloadLink = document.getElementById(config.downloadId);
      const heroButton = config.heroId ? document.getElementById(config.heroId) : null;

      let objectUrl = null;
      if (documentData && documentData.arrayBuffer) {
        try {
          // Rebuild a Blob from stored ArrayBuffer so viewer receives correct bytes
          const uint8 = new Uint8Array(documentData.arrayBuffer);
          const blob = new Blob([uint8], { type: documentData.mimeType || 'application/pdf' });
          objectUrl = createObjectUrl(blob, type);
          console.debug(`Loaded ${type}: ${documentData.fileName || 'unnamed'} (${uint8.byteLength} bytes)`);
        } catch (err) {
          console.error('Failed to rebuild blob from stored arrayBuffer for', type, err);
          objectUrl = null;
        }
      }

      if (viewLink) {
        viewLink.href = objectUrl || config.fallbackHref;
        viewLink.removeAttribute('download');
      }

      if (downloadLink) {
        downloadLink.href = objectUrl || config.fallbackHref;
        downloadLink.download = documentData ? documentData.fileName : config.fallbackDownload;
      }

      if (heroButton) {
        heroButton.href = objectUrl || config.fallbackHref;
        heroButton.download = documentData ? documentData.fileName : config.fallbackDownload;
      }
    });
  }
});
