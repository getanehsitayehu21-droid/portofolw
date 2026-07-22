document.addEventListener('DOMContentLoaded', () => {
  const year = document.getElementById('year');
  if (year) {
    year.textContent = new Date().getFullYear();
  }

  // --- START: Firebase Configuration ---
  // Replace with your actual Firebase config from the Firebase console
  const firebaseConfig = {
    apiKey: "AIzaSyC_9oPZn_KAbqYSDYhuNnFBLPG1l2-dmyw",
    authDomain: "getaneh-portifolow-2dda1.firebaseapp.com",
    projectId: "getaneh-portifolow-2dda1",
    storageBucket: "getaneh-portifolow-2dda1.appspot.com",
    messagingSenderId: "951930880802",
    appId: "1:951930880802:web:bf6583a3e24101a9745b7b",
    measurementId: "G-FNH0KTY2J8"
  };

  // Initialize Firebase
  firebase.initializeApp(firebaseConfig);
  const storage = firebase.storage();
  // --- END: Firebase Configuration ---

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

      const selectedType = documentTypeSelect ? documentTypeSelect.value : 'support';
      uploadInput.dataset.docType = selectedType;
      uploadInput.value = '';
      uploadInput.style.display = 'block'; // Show the file input

      if (uploadStatus) {
        uploadStatus.textContent = 'Password accepted. Please choose a file to upload.';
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
        await uploadDocumentToFirebase(type, file);
        // After upload, we can optionally refresh links, but they will be public URLs now.
        await updateDocumentLinks(); // Refresh links to show the new file
        if (uploadStatus) {
          uploadStatus.textContent = `${file.name} uploaded for ${documentTypes[type].label}.`;
        }
        window.alert('File uploaded successfully.');
      } catch (error) {
        console.error('File upload failed:', error);
        window.alert(`The file could not be uploaded. Error: ${error.message}`);
      }
    });
  }

  updateDocumentLinks().catch((error) => {
    console.error('Unable to load document links from Firebase:', error);
  });

  // accept many file types (images, pdf, docx, txt, etc.), but limit size to 50MB
  function isAllowedFile(file) {
    if (!file) return false;
    const maxBytes = 50 * 1024 * 1024; // 50 MB
    if (file.size && file.size > maxBytes) return false;
    return true;
  }

  // --- Firebase Functions ---

  async function uploadDocumentToFirebase(type, file) {
    // The path where the file will be stored in Firebase Storage
    const filePath = `documents/${type}/${file.name}`;
    const fileRef = storage.ref(filePath);

    // Upload the file
    const uploadTask = fileRef.put(file);

    return new Promise((resolve, reject) => {
      uploadTask.on('state_changed',
        (snapshot) => {
          // You can use this to show upload progress
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          console.log('Upload is ' + progress + '% done');
        },
        (error) => reject(error), // Handle unsuccessful uploads
        () => resolve(uploadTask.snapshot.ref) // Handle successful uploads on complete
      );
    });
  }

  async function updateDocumentLinks() {
    for (const [type, config] of Object.entries(documentTypes)) {
      const viewLink = document.getElementById(config.viewId);
      const downloadLink = document.getElementById(config.downloadId);
      const heroButton = config.heroId ? document.getElementById(config.heroId) : null;

      // Try to get the download URL for the default file name
      const fileRef = storage.ref(`documents/${type}/${config.fallbackDownload}`);
      const url = await fileRef.getDownloadURL().catch(() => null); // Returns null if file doesn't exist

      if (viewLink) {
        viewLink.href = url || config.fallbackHref;
        viewLink.removeAttribute('download');
      }

      if (downloadLink) {
        downloadLink.href = url || config.fallbackHref;
        // The download attribute is no longer needed if the URL is from Firebase
      }

      if (heroButton) {
        heroButton.href = url || config.fallbackHref;
      }
    }
  }
});
