import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {tema, sombra, alfa, ehVerde} from './tema';

export type GanchoProps = {texto: string; destaque?: string[]; corDestaque?: string; corTextoDestaque?: string; posicaoY?: number; fundo?: string; assinatura?: string; painel?: boolean; entrada?: boolean; saida?: boolean; rodape?: string; rodapeY?: number};

// Frase de gancho (primeiros 3s): palavras entram uma a uma; palavras em `destaque` ficam em realce.
export const Gancho: React.FC<GanchoProps> = ({texto, destaque = [], corDestaque, corTextoDestaque, posicaoY, fundo, assinatura, painel, entrada = true, saida: comSaida = true, rodape, rodapeY}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames, height} = useVideoConfig();
  const py = posicaoY ?? (height >= 1920 ? 0.32 : 0.3);
  const palavras = texto.split(/\s+/);
  // saida=false: a frase fica na tela até o último frame (CTA que encerra o reel)
  const saida = comSaida ? interpolate(frame, [durationInFrames - 8, durationInFrames], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1;
  const alvo = new Set(destaque.map((d) => d.toLowerCase()));
  return (
    <AbsoluteFill style={{background: fundo ?? 'transparent'}}>
      <div style={{position: 'absolute', top: `${py * 100}%`, left: 70, right: 70, display: 'flex', flexWrap: 'wrap',
        justifyContent: 'center', gap: '10px 22px', opacity: alfa(fundo, saida),
        // no verde a saída é por escala (sem fade)
        transform: ehVerde(fundo) && saida < 1 ? `scale(${saida})` : undefined,
        // painel opaco atrás da frase: legível sobre qualquer fundo (semitransparente + chroma fica esverdeado)
        ...(painel ? {background: tema.painel, borderRadius: 28, padding: '34px 30px'} : {})}}>
        {palavras.map((p, i) => {
          // entrada=false: frase completa já no 1º frame (o 1º frame vira a capa do reel)
          const s = entrada ? spring({frame: frame - i * 3, fps, config: {damping: 14, stiffness: 160}}) : 1;
          const limpa = p.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
          const realce = alvo.has(limpa);
          return (
            <span key={i} style={{fontFamily: tema.fonteTexto, fontWeight: 800, fontSize: 96, lineHeight: 1.05,
              color: realce ? (corTextoDestaque ?? tema.sobre) : tema.claro, background: realce ? (corDestaque ?? tema.destaque) : 'transparent',
              padding: realce ? '0 14px' : 0, borderRadius: 10,
              textShadow: realce ? 'none' : sombra(fundo, '0 6px 24px rgba(0,0,0,0.65)'),
              transform: `translateY(${(1 - s) * 40}px) scale(${0.85 + 0.15 * s})`, opacity: alfa(fundo, s)}}>
              {p}
            </span>
          );
        })}
        {/* Assinatura opcional (CTA final): nome e credencial abaixo da frase */}
        {assinatura && <div style={{width: '100%', textAlign: 'center', marginTop: 18, fontFamily: tema.fonteTexto,
          fontWeight: 600, fontSize: 44, color: tema.claro, letterSpacing: 1,
          textShadow: sombra(fundo, '0 3px 14px rgba(0,0,0,0.7)'),
          opacity: alfa(fundo, interpolate(frame, [palavras.length * 3, palavras.length * 3 + 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}))}}>
          {assinatura}
        </div>}
      </div>
      {/* Rodapé opcional (CTA final): entra logo depois da frase e fica até o último frame */}
      {rodape && <div style={{position: 'absolute', top: `${(rodapeY ?? 0.8) * 100}%`, left: 90, right: 90,
        background: tema.painel, borderRadius: 22, padding: '22px 30px', textAlign: 'center',
        fontFamily: tema.fonteTexto, fontWeight: 700, fontSize: 50, lineHeight: 1.2, color: tema.claro,
        opacity: alfa(fundo, interpolate(frame, [palavras.length * 3 + 6, palavras.length * 3 + 16], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}))}}>
        {rodape}
      </div>}
    </AbsoluteFill>
  );
};
