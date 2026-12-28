import {Config} from '@remotion/cli/config';
Config.setVideoImageFormat('png');
Config.setOverwriteOutput(true);
// os efeitos WebGL (vinheta, granulação) precisam do ANGLE; no Linux sem placa de vídeo, use swangle
Config.setChromiumOpenGlRenderer(process.platform === 'linux' ? 'swangle' : 'angle');
