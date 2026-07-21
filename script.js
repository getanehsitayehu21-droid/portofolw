document.addEventListener('DOMContentLoaded', () => {
  const year = document.getElementById('year');
  if (year) {
    year.textContent = new Date().getFullYear();
  }

  const resumeButton = document.getElementById('download-resume');
  if (resumeButton) {
    resumeButton.addEventListener('click', async (event) => {
      event.preventDefault();

      try {
        const response = await fetch('assets/resume.pdf');
        if (!response.ok) {
          throw new Error('Unable to fetch resume PDF');
        }

        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const tempLink = document.createElement('a');
        tempLink.href = downloadUrl;
        tempLink.download = 'Getaneh_Sintayehu_Fikiru_Resume.pdf';
        document.body.appendChild(tempLink);
        tempLink.click();
        tempLink.remove();
        window.URL.revokeObjectURL(downloadUrl);
      } catch (error) {
        console.error('Resume download failed:', error);
        window.location.href = 'assets/resume.pdf';
      }
    });
  }
});
