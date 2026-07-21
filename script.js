document.addEventListener('DOMContentLoaded', () => {
  const year = document.getElementById('year');
  if (year) {
    year.textContent = new Date().getFullYear();
  }

  const storageKey = 'portfolioDocuments';
  const password = '1507';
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
  const uploadStatus = document.getElementById('upload-status');

  if (uploadButton && uploadInput) {
    uploadButton.addEventListener('click', () => {
      const enteredPassword = window.prompt('Enter upload password');
      if (enteredPassword === null) {
        return;
      }

      if (enteredPassword !== password) {
        window.alert('Incorrect password. Please enter 1507.');
        return;
      }

      const docTypeName = window.prompt('Enter document type: resume, certificate, support');
      const normalisedType = normaliseDocumentType(docTypeName);

      if (!normalisedType) {
        window.alert('Please enter one of: resume, certificate, support');
        return;
      }

      uploadInput.dataset.docType = normalisedType;
      uploadInput.click();
    });

    uploadInput.addEventListener('change', async () => {
      const file = uploadInput.files && uploadInput.files[0];
      const type = uploadInput.dataset.docType || 'support';

      if (!file) {
        return;
      }

      try {
        const dataUrl = await readFileAsDataUrl(file);
        saveDocument(type, {
          fileName: file.name,
          dataUrl,
          mimeType: file.type || 'application/pdf',
        });
        updateDocumentLinks();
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

  updateDocumentLinks();

  function normaliseDocumentType(value) {
    if (!value) {
      return null;
    }

    const cleanValue = value.trim().toLowerCase();
    if (cleanValue === 'resume' || cleanValue === 'cv') {
      return 'resume';
    }
    if (cleanValue === 'certificate' || cleanValue === 'cert') {
      return 'certificate';
    }
    if (cleanValue === 'support' || cleanValue === 'supporting' || cleanValue === 'document' || cleanValue === 'documents') {
      return 'support';
    }

    return null;
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Unable to read file'));
      reader.readAsDataURL(file);
    });
  }

  function saveDocument(type, documentData) {
    const savedDocuments = loadSavedDocuments();
    savedDocuments[type] = documentData;
    localStorage.setItem(storageKey, JSON.stringify(savedDocuments));
  }

  function loadSavedDocuments() {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : {};
    } catch (error) {
      console.error('Unable to load uploaded documents:', error);
      return {};
    }
  }

  function updateDocumentLinks() {
    const savedDocuments = loadSavedDocuments();

    Object.entries(documentTypes).forEach(([type, config]) => {
      const documentData = savedDocuments[type];
      const viewLink = document.getElementById(config.viewId);
      const downloadLink = document.getElementById(config.downloadId);
      const heroButton = config.heroId ? document.getElementById(config.heroId) : null;

      if (viewLink) {
        viewLink.href = documentData ? documentData.dataUrl : config.fallbackHref;
        viewLink.download = documentData ? documentData.fileName : '';
      }

      if (downloadLink) {
        downloadLink.href = documentData ? documentData.dataUrl : config.fallbackHref;
        downloadLink.download = documentData ? documentData.fileName : config.fallbackDownload;
      }

      if (heroButton) {
        heroButton.href = documentData ? documentData.dataUrl : config.fallbackHref;
        heroButton.download = documentData ? documentData.fileName : config.fallbackDownload;
      }
    });
  }
});
