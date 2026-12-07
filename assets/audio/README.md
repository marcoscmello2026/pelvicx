# Áudio

O PelvicX Trainer não depende de arquivos de áudio externos nesta V1.0.

Os tons de transição de fase são sintetizados em tempo real com a **Web Audio API** em `js/trainer.js`:

- preparação: 440 Hz
- contração: 660 Hz
- relaxamento: 392 Hz
- descanso: 330 Hz
- finalização: 523 Hz

O áudio é opcional, depende de preferência salva e só é iniciado após uma ação do usuário. A vibração usa a **Vibration API** quando o dispositivo oferece suporte.

Para uma versão futura, esta pasta pode receber locuções ou ambiências com licença de uso documentada, respeitando privacidade e acessibilidade.
