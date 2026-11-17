/* 操作說明視窗 */
import { $, bindModal } from '../dom.js';

const helpModal = $('helpModal');
$('btnHelp').addEventListener('click', () => helpModal.classList.add('open'));
bindModal(helpModal, $('helpClose'));
