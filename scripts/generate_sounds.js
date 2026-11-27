const fs = require('fs');
const path = require('path');

function createWavBuffer(sampleRate, samples) {
  const numChannels = 1;
  const bytesPerSample = 2; // 16-bit
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples.length * bytesPerSample;
  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);

  // fmt subchunk
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // Subchunk1Size
  buffer.writeUInt16LE(1, 20);  // AudioFormat: PCM = 1
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(16, 34); // BitsPerSample

  // data subchunk
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  // Write PCM samples
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    const val = s < 0 ? s * 0x8000 : s * 0x7FFF;
    buffer.writeInt16LE(Math.floor(val), offset);
    offset += 2;
  }

  return buffer;
}

const SR = 22050; // 22.05 kHz for ultra-compact and fast loading

// 1. Click
{
  const dur = 0.05;
  const N = Math.floor(dur * SR);
  const samples = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const env = Math.exp(-t * 60);
    samples[i] = Math.sin(2 * Math.PI * 750 * t) * env * 0.5;
  }
  fs.writeFileSync('assets/sounds/click.wav', createWavBuffer(SR, samples));
}

// 2. Coin
{
  const dur = 0.22;
  const N = Math.floor(dur * SR);
  const samples = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const freq = 1200 + t * 1800;
    const env = Math.exp(-t * 14);
    samples[i] = (Math.sin(2 * Math.PI * freq * t) + 0.4 * Math.sin(2 * Math.PI * (freq * 1.5) * t)) * env * 0.45;
  }
  fs.writeFileSync('assets/sounds/coin.wav', createWavBuffer(SR, samples));
}

// 3. Fragment (+1s crystalline ping)
{
  const dur = 0.35;
  const N = Math.floor(dur * SR);
  const samples = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const env = Math.exp(-t * 9);
    const s1 = Math.sin(2 * Math.PI * 880 * t);
    const s2 = Math.sin(2 * Math.PI * 1320 * t);
    const s3 = Math.sin(2 * Math.PI * 1760 * t);
    samples[i] = (s1 * 0.4 + s2 * 0.35 + s3 * 0.25) * env * 0.5;
  }
  fs.writeFileSync('assets/sounds/fragment.wav', createWavBuffer(SR, samples));
}

// 4. Crash
{
  const dur = 0.45;
  const N = Math.floor(dur * SR);
  const samples = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const env = Math.exp(-t * 8);
    const noise = (Math.random() * 2 - 1) * 0.6;
    const sub = Math.sin(2 * Math.PI * (140 - t * 180) * t) * 0.5;
    samples[i] = (noise + sub) * env * 0.6;
  }
  fs.writeFileSync('assets/sounds/crash.wav', createWavBuffer(SR, samples));
}

// 5. Freeze
{
  const dur = 0.4;
  const N = Math.floor(dur * SR);
  const samples = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const env = Math.exp(-t * 6);
    const freq = 1400 * Math.exp(-t * 5);
    samples[i] = Math.sin(2 * Math.PI * freq * t) * env * 0.45;
  }
  fs.writeFileSync('assets/sounds/freeze.wav', createWavBuffer(SR, samples));
}

// 6. Rewind
{
  const dur = 0.35;
  const N = Math.floor(dur * SR);
  const samples = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const env = Math.exp(-(dur - t) * 7);
    const freq = 180 + Math.pow(t / dur, 2) * 1600;
    samples[i] = Math.sin(2 * Math.PI * freq * t) * env * 0.45;
  }
  fs.writeFileSync('assets/sounds/rewind.wav', createWavBuffer(SR, samples));
}

// 7. Steal
{
  const dur = 0.28;
  const N = Math.floor(dur * SR);
  const samples = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const env = Math.exp(-t * 11);
    const s1 = Math.sin(2 * Math.PI * 450 * t);
    const s2 = Math.sin(2 * Math.PI * 900 * t);
    samples[i] = (s1 * 0.6 + s2 * 0.4) * env * 0.5;
  }
  fs.writeFileSync('assets/sounds/steal.wav', createWavBuffer(SR, samples));
}

// 8. Cyberpunk Synthwave Background Music Loop (4-bar seamless loop, ~4.0 seconds)
{
  const bpm = 120;
  const barDur = (60 / bpm) * 4; // 2.0s per bar, 2 bars = 4.0s
  const totalDur = barDur * 2;
  const N = Math.floor(totalDur * SR);
  const samples = new Float32Array(N);

  const bassNotes = [110, 110, 130.81, 146.83, 110, 110, 98, 123.47]; // A2, C3, D3, G2, B2
  const noteDur = totalDur / bassNotes.length;

  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const noteIdx = Math.floor(t / noteDur) % bassNotes.length;
    const noteTime = t % noteDur;
    const baseFreq = bassNotes[noteIdx];

    // Pulsing synth bass
    const bassEnv = Math.exp(-noteTime * 4.5);
    const bass = (
      Math.sin(2 * Math.PI * baseFreq * t) +
      0.5 * Math.sin(2 * Math.PI * baseFreq * 2 * t)
    ) * bassEnv * 0.35;

    // Atmospheric arpeggiated high lead synth
    const arpFreq = baseFreq * 4 * (1 + 0.25 * Math.floor((t * 8) % 4));
    const arpEnv = Math.exp(-(t % 0.125) * 12);
    const arp = Math.sin(2 * Math.PI * arpFreq * t) * arpEnv * 0.15;

    // Soft 4-on-the-floor kick pulse
    const kickTime = t % 0.5;
    const kickEnv = Math.exp(-kickTime * 25);
    const kick = Math.sin(2 * Math.PI * (110 - kickTime * 120) * kickTime) * kickEnv * 0.25;

    samples[i] = bass + arp + kick;
  }

  fs.writeFileSync('assets/sounds/bgm.wav', createWavBuffer(SR, samples));
}

console.log('Successfully generated all arcade sound effects and background music!');
