const COPY_VIDEO = {
  mp4: ["h264", "hevc", "mpeg4"], mov: ["h264", "hevc", "mpeg4"],
  mkv: ["h264", "hevc", "vp8", "vp9", "mpeg4", "av1"], webm: ["vp8", "vp9", "av1"],
  avi: ["mpeg4"], mpeg: ["mpeg2video"], wmv: ["wmv2"],
};
const COPY_AUDIO = {
  mp4: ["aac", "alac"], mov: ["aac", "alac", "pcm_s16le", "pcm_s24le"],
  mkv: ["aac", "mp3", "opus", "vorbis", "flac", "ac3"], webm: ["opus", "vorbis"],
  avi: ["mp3", "pcm_s16le"], mpeg: ["mp2"], wmv: ["wmav2"],
};
const positive = value => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : null;
function resolveVideoPreservation(format, video, audio, settings = {}) {
  const preserve = settings.preserveExistingSettings !== false;
  const videoCopy = preserve && (COPY_VIDEO[format] || []).includes(video.codec_name);
  const audioCopy = preserve && (COPY_AUDIO[format] || []).includes(audio?.codec_name);
  const videoBitrate = positive(video.bit_rate);
  const audioBitrate = positive(audio?.bit_rate);
  return { preserve, videoCopy, audioCopy, videoBitrate, audioBitrate };
}
module.exports = { resolveVideoPreservation };
