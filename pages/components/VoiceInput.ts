export class VoiceInput {
  private button: HTMLElement;
  private statusEl: HTMLElement;
  private recognition: any;
  private isRecording = false;
  public onTranscript: ((transcript: string) => void) | null = null;

  constructor(button: HTMLElement, statusEl: HTMLElement) {
    this.button = button;
    this.statusEl = statusEl;

    // Check if browser supports Speech Recognition
    const SpeechRecognition = (window as any).SpeechRecognition || 
                              (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      this.button.style.display = 'none';
      console.warn('Speech Recognition not supported in this browser');
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = false;
    this.recognition.lang = 'en-US';

    this.recognition.onstart = () => {
      this.isRecording = true;
      this.button.classList.add('recording');
      this.updateStatus('Listening...');
    };

    this.recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      this.updateStatus(`Heard: "${transcript}"`);
      
      if (this.onTranscript) {
        this.onTranscript(transcript);
      }

      // Reset after a short delay
      setTimeout(() => {
        this.updateStatus('');
        this.button.classList.remove('recording');
        this.isRecording = false;
      }, 2000);
    };

    this.recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      this.updateStatus(`Error: ${event.error}`);
      this.button.classList.remove('recording');
      this.isRecording = false;

      setTimeout(() => {
        this.updateStatus('');
      }, 3000);
    };

    this.recognition.onend = () => {
      this.button.classList.remove('recording');
      this.isRecording = false;
      if (this.statusEl.textContent === 'Listening...') {
        this.updateStatus('');
      }
    };

    this.button.addEventListener('click', () => {
      this.toggleRecording();
    });
  }

  private toggleRecording() {
    if (this.isRecording) {
      this.recognition.stop();
    } else {
      try {
        this.recognition.start();
      } catch (error) {
        console.error('Failed to start recognition:', error);
        this.updateStatus('Failed to start. Please try again.');
      }
    }
  }

  private updateStatus(text: string) {
    this.statusEl.textContent = text;
    if (text) {
      this.statusEl.classList.add('active');
    } else {
      this.statusEl.classList.remove('active');
    }
  }

  stop() {
    if (this.isRecording) {
      this.recognition.stop();
    }
  }
}

