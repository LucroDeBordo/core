// src/main.tsx — Inicialização React com proteção de elemento #root
// MPL-2.0 — https://www.mozilla.org/MPL/2.0/
// github.com/LucroDeBordo/core — RCF§2/10
// Autoria Git: JeanCarloEM <jeancarlo@jeancarloem.com>

import './ui/identidade.css'
import './ui/estudo.css'
import './ui/oficina.css'
import './ui/conta.css'
import './ui/premissas.css'
import './ui/revisao.css'
import * as motor from './ui/oficina'
import { montar } from './ui/planejador.js'
import { entrada } from './ui/acesso'

const ui = montar(motor)
void entrada(id => {
  motor.escopo(id)
  ui.iniciarPlanejador()
})
