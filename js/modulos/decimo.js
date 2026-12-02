/* js/modulos/decimo.js — edite este arquivo para alterar só este módulo */
    const COLECAO_RECIBOS_13 = 'recibos_13_sistema';
    const COLECAO_RECIBOS_13_FALLBACK = 'holerites_sistema';
    window.recibos13Encontrados = window.recibos13Encontrados || {};
    let signaturePadDecimo = null;
    let recibo13AssinaturaIdAtual = null;
    let r13AnexoPendente = null;

    function rotuloParcela13(parcela) {
        const p = String(parcela || '').toLowerCase();
        if (p === 'segunda') return '2ª parcela do 13º salário';
        if (p === 'ambas' || p === 'integral') return '1ª e 2ª parcelas do 13º salário';
        return '1ª parcela do 13º salário';
    }

    function urlLogoEmpresa13(nomeEmpresa) {
        const nome = String(nomeEmpresa || '');
        if (typeof LOGOS_EMPRESAS !== 'undefined' && LOGOS_EMPRESAS[nome]) return LOGOS_EMPRESAS[nome];
        if (window.LOGOS_EMPRESAS && window.LOGOS_EMPRESAS[nome]) return window.LOGOS_EMPRESAS[nome];
        return 'https://i.postimg.cc/zDRJMSTn/69420f5a-5b80-457e-8146-00485162d7f2.jpg';
    }

    function numeroMoeda13(v) {
        if (typeof v === 'number' && Number.isFinite(v)) return v;
        if (typeof parseMoedaLocal === 'function') return parseMoedaLocal(v) || 0;
        return Number(String(v || '').replace(/\./g, '').replace(',', '.')) || 0;
    }

    function parcelasDoRecibo13(d) {
        d = d || {};
        const p = String(d.parcela || '').toLowerCase();
        let v1 = numeroMoeda13(d.valor_primeira_num != null ? d.valor_primeira_num : d.valor_primeira);
        let v2 = numeroMoeda13(d.valor_segunda_num != null ? d.valor_segunda_num : d.valor_segunda);
        const totalBruto = numeroMoeda13(d.valor_num != null ? d.valor_num : d.valor);
        let tem1 = d.tem_primeira === true || d.tem_primeira === 'true';
        let tem2 = d.tem_segunda === true || d.tem_segunda === 'true';
        if (!tem1 && !tem2) {
            if (p === 'segunda') tem2 = true;
            else if (p === 'ambas' || p === 'integral') { tem1 = true; tem2 = true; }
            else tem1 = true;
        }
        if (tem1 && !v1 && totalBruto && !tem2) v1 = totalBruto;
        if (tem2 && !v2 && totalBruto && !tem1) v2 = totalBruto;
        const total = (v1 + v2) > 0 ? (v1 + v2) : totalBruto;
        return { tem1: !!tem1, tem2: !!tem2, v1: v1, v2: v2, total: total, p: p };
    }

    function dataHojeIsoLocal() {
        const d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function dataIsoParaBr(iso) {
        const s = String(iso || '').trim();
        const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (m) return m[3] + '/' + m[2] + '/' + m[1];
        return s;
    }

    function agoraBr() {
        const d = new Date();
        return {
            data: String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(),
            hora: String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'),
            ts: d.getTime()
        };
    }

    function preencherAnoRecibo13() {
        const el = document.getElementById('r13-ano');
        if (el && !el.value) el.value = String(new Date().getFullYear());
        const dt = document.getElementById('r13-data');
        if (dt && !dt.value) dt.value = dataHojeIsoLocal();
    }

    function montarTextoRecibo13(d) {
        const pars = parcelasDoRecibo13(d);
        const empresa = escapeHtmlBasico(d.empresa_id || '');
        const nome = escapeHtmlBasico(d.nome || '');
        const cpf = escapeHtmlBasico(d.cpf || '—');
        const valor = escapeHtmlBasico(formatarMoeda(pars.total));
        const parcela = escapeHtmlBasico(rotuloParcela13(d.parcela));
        const ano = escapeHtmlBasico(String(d.ano || ''));
        const tipo = escapeHtmlBasico(d.tipo || '');
        const dataPag = escapeHtmlBasico(d.data_pagamento || d.data_criacao || '');
        const obs = d.observacao ? (' Observação: <i>' + escapeHtmlBasico(d.observacao) + '</i>.') : '';
        return ''
            + '<p style="text-align:justify;line-height:1.6;margin:0;">Eu, <b>' + nome + '</b>, CPF <b>' + cpf + '</b>, '
            + 'declaro ter recebido da empresa <b>' + empresa + '</b> a importância de <b>' + valor + '</b> '
            + '(' + tipo + '), referente à <b>' + parcela + '</b> do ano de <b>' + ano + '</b>, na data de <b>' + dataPag + '</b>.'
            + obs
            + '</p>';
    }

    function htmlViaOficialRecibo13(d, via, opts) {
        opts = opts || {};
        const pars = parcelasDoRecibo13(d);
        const empresa = escapeHtmlBasico(d.empresa_id || getEmpresaGestor() || 'Empresa');
        const nome = escapeHtmlBasico(d.nome || '');
        const cpf = escapeHtmlBasico(d.cpf || '—');
        const ano = escapeHtmlBasico(String(d.ano || ''));
        const tipo = escapeHtmlBasico(d.tipo || '');
        const data = escapeHtmlBasico(d.data_pagamento || d.data_criacao || '');
        const obs = d.observacao ? escapeHtmlBasico(d.observacao) : '';
        const logo = urlLogoEmpresa13(d.empresa_id || getEmpresaGestor());
        const viaTxt = via === 'funcionario' ? 'Via do funcionário' : 'Via da empresa';
        const assinado = String(d.status || '').toLowerCase() === 'assinado';
        const boxParc = function (marcada, titulo, valorNum) {
            const fundo = marcada ? '#eef6ff' : '#f4f6f8';
            const borda = marcada ? '#1a2a43' : '#cfd6de';
            const marca = marcada ? 'X' : '';
            const valorTxt = marcada && valorNum > 0 ? formatarMoeda(Number(valorNum) || 0) : '—';
            return '<div style="flex:1;min-width:200px;border:2px solid ' + borda + ';background:' + fundo + ';border-radius:10px;padding:12px 14px;">'
                + '<div style="display:flex;align-items:center;gap:10px;">'
                + '<div style="width:22px;height:22px;border:2px solid #1a2a43;border-radius:4px;background:#fff;text-align:center;font-weight:800;line-height:18px;color:#1a2a43;">' + marca + '</div>'
                + '<div style="font-weight:800;color:#1a2a43;font-size:14px;letter-spacing:.4px;">' + titulo + '</div>'
                + '</div>'
                + '<div style="margin-top:8px;font-size:18px;font-weight:800;color:#1a2a43;">' + escapeHtmlBasico(valorTxt) + '</div>'
                + '</div>';
        };
        const imgAss = (assinado && d.assinatura)
            ? '<div style="text-align:center;margin-top:22px;"><img src="' + d.assinatura + '" alt="Assinatura" style="max-height:78px;"><div style="border-top:1px solid #1a2a43;width:70%;margin:6px auto 0;padding-top:6px;font-weight:700;">' + nome + '</div><div style="font-size:11px;color:#666;">Assinatura do funcionário</div></div>'
            : '<div style="text-align:center;margin-top:36px;"><div style="border-top:1px solid #1a2a43;width:70%;margin:40px auto 0;padding-top:6px;font-weight:700;">' + nome + '</div><div style="font-size:11px;color:#666;">Assinatura do funcionário</div></div>';
        return '<div style="width:100%;box-sizing:border-box;background:#fff;border:1px solid #1a2a43;padding:22px 26px 18px;color:#111;">'
            + '<div style="text-align:right;font-size:10px;color:#666;margin-bottom:6px;">' + viaTxt + '</div>'
            + '<div style="display:flex;align-items:center;gap:16px;border-bottom:3px solid #1a2a43;padding-bottom:14px;margin-bottom:16px;">'
            + (opts.semLogo ? '' : '<img src="' + logo + '" crossorigin="anonymous" alt="Logo" style="max-height:72px;max-width:120px;object-fit:contain;">')
            + '<div style="flex:1;">'
            + '<div style="font-size:16px;font-weight:800;color:#1a2a43;letter-spacing:.4px;">' + empresa + '</div>'
            + '<div style="font-size:18px;font-weight:800;color:#1a2a43;margin-top:4px;">RECIBO DE 13º SALÁRIO</div>'
            + '<div style="font-size:12px;color:#555;margin-top:2px;">Exercício ' + ano + '</div>'
            + '</div></div>'
            + '<div style="display:flex;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap;">'
            + '<div style="border:2px solid #d4a017;background:#fff8e6;border-radius:8px;padding:8px 14px;min-width:160px;">'
            + '<div style="font-size:10px;font-weight:800;color:#8a6d12;letter-spacing:.6px;">DATA</div>'
            + '<div style="font-size:18px;font-weight:800;color:#1a2a43;">' + data + '</div>'
            + '</div>'
            + '<div style="border:1px solid #d0d7de;background:#f8fafc;border-radius:8px;padding:8px 14px;min-width:160px;">'
            + '<div style="font-size:10px;font-weight:800;color:#666;letter-spacing:.6px;">PAGAMENTO</div>'
            + '<div style="font-size:16px;font-weight:800;color:#1a2a43;">' + tipo + '</div>'
            + '</div></div>'
            + '<p style="text-align:justify;line-height:1.55;font-size:13px;margin:0 0 14px;">'
            + 'Eu, <b>' + nome + '</b>, CPF <b>' + cpf + '</b>, recebi da empresa <b>' + empresa + '</b> a importância de <b>'
            + escapeHtmlBasico(formatarMoeda(Number(pars.total) || 0)) + '</b>, referente ao 13º salário do ano de <b>' + ano + '</b>, conforme marcado abaixo.'
            + '</p>'
            + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;">'
            + boxParc(pars.tem1, '1ª PARCELA', pars.v1)
            + boxParc(pars.tem2, '2ª PARCELA', pars.v2)
            + '</div>'
            + '<div style="background:#1a2a43;color:#fff;border-radius:8px;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;">'
            + '<span style="font-weight:700;font-size:13px;">TOTAL RECEBIDO</span>'
            + '<span style="font-weight:800;font-size:20px;color:#ffd76a;">' + escapeHtmlBasico(formatarMoeda(Number(pars.total) || 0)) + '</span>'
            + '</div>'
            + (obs ? '<p style="margin:12px 0 0;font-size:12px;color:#444;"><b>Observação:</b> ' + obs + '</p>' : '')
            + '<p style="margin:12px 0 0;font-size:11px;color:#555;text-align:justify;">Este recibo quita as parcelas marcadas do 13º salário. Conferi o valor e confirmo o recebimento na data acima.</p>'
            + imgAss
            + '</div>';
    }

    function dadosFormularioRecibo13() {
        const funcId = document.getElementById('r13-func-select') && document.getElementById('r13-func-select').value;
        const empresaLogada = getEmpresaGestor();
        const funcionario = (window.listaFuncionarios && window.listaFuncionarios[funcId]) || {};
        const tem1 = !!(document.getElementById('r13-tem-primeira') && document.getElementById('r13-tem-primeira').checked);
        const tem2 = !!(document.getElementById('r13-tem-segunda') && document.getElementById('r13-tem-segunda').checked);
        const v1Txt = document.getElementById('r13-valor-1') ? document.getElementById('r13-valor-1').value : '';
        const v2Txt = document.getElementById('r13-valor-2') ? document.getElementById('r13-valor-2').value : '';
        const v1 = tem1 ? numeroMoeda13(v1Txt) : 0;
        const v2 = tem2 ? numeroMoeda13(v2Txt) : 0;
        const valorNum = v1 + v2;
        const ano = Number(document.getElementById('r13-ano') && document.getElementById('r13-ano').value);
        const parcela = (tem1 && tem2) ? 'ambas' : (tem2 ? 'segunda' : 'primeira');
        const tipo = document.getElementById('r13-tipo') ? document.getElementById('r13-tipo').value : 'PIX';
        const dataIso = document.getElementById('r13-data') ? document.getElementById('r13-data').value : '';
        const obs = document.getElementById('r13-obs') ? String(document.getElementById('r13-obs').value || '').trim() : '';
        return {
            funcId: funcId,
            empresaLogada: empresaLogada,
            funcionario: funcionario,
            tem1: tem1,
            tem2: tem2,
            v1: v1,
            v2: v2,
            v1Txt: v1Txt,
            v2Txt: v2Txt,
            valorNum: valorNum,
            ano: ano,
            parcela: parcela,
            tipo: tipo,
            dataIso: dataIso,
            obs: obs
        };
    }

    window.atualizarPreviewRecibo13 = function () {
        const c1 = document.getElementById('r13-tem-primeira');
        const c2 = document.getElementById('r13-tem-segunda');
        const v1el = document.getElementById('r13-valor-1');
        const v2el = document.getElementById('r13-valor-2');
        if (v1el) v1el.disabled = !(c1 && c1.checked);
        if (v2el) v2el.disabled = !(c2 && c2.checked);
        const box = document.getElementById('r13-preview');
        if (!box) return;
        const f = dadosFormularioRecibo13();
        const funcionario = f.funcionario || {};
        const mock = {
            empresa_id: f.empresaLogada || 'Empresa',
            nome: funcionario.nome || 'Funcionário',
            cpf: (typeof obterCpfDoFuncionario === 'function' ? obterCpfDoFuncionario(funcionario) : (funcionario.cpf || '')) || '—',
            ano: f.ano || new Date().getFullYear(),
            parcela: f.parcela,
            tem_primeira: f.tem1,
            tem_segunda: f.tem2,
            valor_primeira_num: f.v1,
            valor_segunda_num: f.v2,
            valor_num: f.valorNum,
            tipo: f.tipo,
            observacao: f.obs,
            data_pagamento: dataIsoParaBr(f.dataIso) || dataIsoParaBr(dataHojeIsoLocal())
        };
        box.innerHTML = htmlViaOficialRecibo13(mock, 'empresa');
    };

    async function garantirAuthRecibo13() {
        if (typeof ensureAuth === 'function') {
            try { await ensureAuth(); } catch (_) {}
        }
    }

    function recibo13EhLocal(id) {
        return String(id || '').indexOf('local13_') === 0;
    }

    function colecaoDocRecibo13(d) {
        if (d && d._colecao && d._colecao !== 'local') return d._colecao;
        return COLECAO_RECIBOS_13;
    }

    function itemEhRecibo13(item) {
        if (!item) return false;
        return item.eh_recibo_13 === true || String(item.modulo || '') === 'decimo';
    }

    function validarFormularioRecibo13() {
        const f = dadosFormularioRecibo13();
        if (!f.empresaLogada) return { ok: false, msg: 'Sessão do gestor inválida.' };
        if (!f.funcId) return { ok: false, msg: 'Selecione o funcionário.' };
        if (!f.ano || f.ano < 2000) return { ok: false, msg: 'Informe o ano do 13º.' };
        if (!f.tem1 && !f.tem2) return { ok: false, msg: 'Marque a 1ª parcela, a 2ª parcela ou as duas.' };
        if (f.tem1 && f.v1 <= 0) return { ok: false, msg: 'Informe o valor da 1ª parcela.' };
        if (f.tem2 && f.v2 <= 0) return { ok: false, msg: 'Informe o valor da 2ª parcela.' };
        if (!f.valorNum || f.valorNum <= 0) return { ok: false, msg: 'Informe o valor do recibo.' };
        return { ok: true, f: f };
    }

    function montarPayloadRecibo13(f) {
        const agora = agoraBr();
        const payload = {
            empresa_id: f.empresaLogada,
            funcionario_id: f.funcId,
            nome: f.funcionario.nome || '',
            cpf: (typeof obterCpfDoFuncionario === 'function' ? obterCpfDoFuncionario(f.funcionario) : (f.funcionario.cpf || '')) || '',
            ano: f.ano,
            parcela: f.parcela,
            parcela_label: rotuloParcela13(f.parcela),
            tem_primeira: !!f.tem1,
            tem_segunda: !!f.tem2,
            valor_primeira: f.v1Txt || '',
            valor_primeira_num: Number(f.v1) || 0,
            valor_segunda: f.v2Txt || '',
            valor_segunda_num: Number(f.v2) || 0,
            valor: formatarMoeda(f.valorNum),
            valor_num: Number(f.valorNum) || 0,
            tipo: f.tipo || 'PIX',
            observacao: f.obs || '',
            data_pagamento: dataIsoParaBr(f.dataIso) || agora.data,
            data_criacao: agora.data,
            hora_criacao: agora.hora,
            timestamp: agora.ts,
            status: 'pendente',
            tem_anexo: false,
            modulo: 'decimo',
            eh_recibo_13: true
        };
        payload.texto = montarTextoRecibo13(payload);
        return payload;
    }

    async function gravarRecibo13Firestore(payload) {
        await garantirAuthRecibo13();
        let limpo = payload;
        try { limpo = JSON.parse(JSON.stringify(payload)); } catch (_) {}
        const tentativas = [COLECAO_RECIBOS_13, COLECAO_RECIBOS_13_FALLBACK];
        let ultimoErro = null;
        for (let i = 0; i < tentativas.length; i++) {
            try {
                const ref = await addDoc(collection(db, tentativas[i]), limpo);
                return Object.assign({ id: ref.id, _colecao: tentativas[i] }, limpo);
            } catch (e) {
                ultimoErro = e;
                console.warn('Falha ao gravar 13º em ' + tentativas[i], e);
            }
        }
        throw ultimoErro || new Error('firestore');
    }

    async function criarRecibo13NoSistema() {
        const v = validarFormularioRecibo13();
        if (!v.ok) {
            Swal.fire('Atenção', v.msg, 'warning');
            return null;
        }
        const payload = montarPayloadRecibo13(v.f);
        try {
            const criado = await gravarRecibo13Firestore(payload);
            window.recibos13Encontrados[criado.id] = criado;
            return criado;
        } catch (e) {
            console.warn('Recibo 13º sem Firebase, seguindo no dispositivo', e);
            const localId = 'local13_' + Date.now();
            const criado = Object.assign({ id: localId, _colecao: 'local' }, payload);
            window.recibos13Encontrados[localId] = criado;
            return criado;
        }
    }

    function linkAssinaturaRecibo13(id) {
        return window.location.origin + window.location.pathname + '?recibo13=' + id;
    }

    function msgWhatsRecibo13(criado, link) {
        const pars = parcelasDoRecibo13(criado);
        return '*' + (criado.empresa_id || 'Empresa') + '*\n\nOlá ' + (criado.nome || '') + ', segue o recibo de 13º (' + rotuloParcela13(criado.parcela) + ' / ' + criado.ano + ') no valor de ' + formatarMoeda(pars.total) + '.\nData: ' + (criado.data_pagamento || '') + '\n\nAssine neste link:\n' + link;
    }

    async function oferecerEnvioRecibo13(criado) {
        const local = recibo13EhLocal(criado.id);
        const link = local ? '' : linkAssinaturaRecibo13(criado.id);
        const result = await Swal.fire({
            title: 'Recibo de 13º gerado',
            html: local
                ? '<p style="font-size:13px;color:#444;margin:0 0 8px;">PDF pronto para enviar ou imprimir. A assinatura online fica disponível quando o recibo for gravado na nuvem.</p>'
                : '<p style="font-size:13px;color:#444;margin:0 0 8px;">PDF com logo, data, 1ª e 2ª parcela. Envie o arquivo ou o link de assinatura.</p>',
            icon: 'success',
            showDenyButton: true,
            showCancelButton: !local,
            confirmButtonColor: '#25D366',
            denyButtonColor: '#217346',
            cancelButtonColor: '#1a2a43',
            confirmButtonText: '🟢 Enviar PDF no WhatsApp',
            denyButtonText: '📥 Baixar PDF',
            cancelButtonText: 'Link para assinar'
        });
        if (result.isConfirmed) {
            await window.enviarPdfRecibo13Whats(criado.id);
            return;
        }
        if (result.isDenied) {
            await window.baixarPdfRecibo13(criado.id);
            return;
        }
        if (local) return;
        const funcionario = window.listaFuncionarios && window.listaFuncionarios[criado.funcionario_id];
        const msgWhats = msgWhatsRecibo13(criado, link);
        if (funcionario && funcionario.tel) {
            window.open('https://api.whatsapp.com/send?phone=55' + funcionario.tel + '&text=' + encodeURIComponent(msgWhats), '_blank');
        } else {
            navigator.clipboard.writeText(link);
            Swal.fire('Aviso', 'Este funcionário não tem telefone cadastrado. O link de assinatura foi copiado.', 'info');
        }
    }

    function htmlDocumentoImpressaoRecibo13(dados) {
        return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>Recibo de 13º</title>'
            + '<style>@page{size:A4;margin:12mm;} body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:0;padding:12px;background:#fff;} .via-pag{page-break-after:always;} .via-pag:last-child{page-break-after:auto;} @media print { .no-print{display:none;} body{padding:0;} }</style></head><body>'
            + '<div class="no-print" style="text-align:center;margin-bottom:12px;"><button onclick="window.print()" style="padding:10px 18px;font-weight:700;cursor:pointer;">Imprimir</button></div>'
            + '<div class="via-pag">' + htmlViaOficialRecibo13(dados, 'empresa') + '</div>'
            + '<div class="via-pag">' + htmlViaOficialRecibo13(dados, 'funcionario') + '</div>'
            + '<script>setTimeout(function(){window.print();},500);<\/script></body></html>';
    }

    function holderPdfRecibo13() {
        let el = document.getElementById('area-pdf-recibo-13');
        if (el) return el;
        el = document.createElement('div');
        el.id = 'area-pdf-recibo-13';
        el.style.cssText = 'position:absolute;left:-9999px;top:0;background:#fff;width:794px;color:#111;font-family:Arial,Helvetica,sans-serif;';
        document.body.appendChild(el);
        return el;
    }

    function nomeArquivoRecibo13(dados) {
        const nome = String(dados.nome || 'funcionario').replace(/\s+/g, '_');
        const data = String(dados.data_pagamento || dados.data_criacao || 'sem-data').replace(/\//g, '-');
        return 'Recibo_13_' + nome + '_' + (dados.ano || '') + '_' + data + '.pdf';
    }

    async function esperarImagensPdf13(el) {
        const imgs = Array.from(el.querySelectorAll('img'));
        await Promise.all(imgs.map(function (img) {
            if (img.complete && img.naturalWidth) return Promise.resolve();
            return new Promise(function (res) {
                img.onload = res;
                img.onerror = res;
                setTimeout(res, 2500);
            });
        }));
    }

    async function montarPdfRecibo13(dados, semLogo) {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        const holder = holderPdfRecibo13();
        const vias = ['empresa', 'funcionario'];
        for (let i = 0; i < vias.length; i++) {
            holder.innerHTML = htmlViaOficialRecibo13(dados, vias[i], { semLogo: !!semLogo });
            await esperarImagensPdf13(holder);
            await new Promise(function (r) { setTimeout(r, 80); });
            const canvasImg = await html2canvas(holder.firstChild || holder, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
            const imgData = canvasImg.toDataURL('image/jpeg', 0.95);
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const imgH = (canvasImg.height * pdfWidth) / canvasImg.width;
            if (i > 0) pdf.addPage();
            pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, Math.min(imgH, pdfHeight));
        }
        const blob = pdf.output('blob');
        return { blob: blob, url: URL.createObjectURL(blob), nomeArquivo: nomeArquivoRecibo13(dados) };
    }

    async function criarPdfRecibo13Blob(dados) {
        if (!window.jspdf || !window.jspdf.jsPDF || typeof html2canvas !== 'function') {
            throw new Error('pdf');
        }
        try {
            return await montarPdfRecibo13(dados, false);
        } catch (e) {
            console.warn('PDF 13º com logo falhou, tentando sem imagem', e);
            return await montarPdfRecibo13(dados, true);
        }
    }

    async function obterRecibo13PorId(id) {
        if (!id) return null;
        if (window.recibos13Encontrados && window.recibos13Encontrados[id]) {
            return window.recibos13Encontrados[id];
        }
        if (recibo13EhLocal(id)) return null;
        await garantirAuthRecibo13();
        const colecoes = [COLECAO_RECIBOS_13, COLECAO_RECIBOS_13_FALLBACK];
        for (let i = 0; i < colecoes.length; i++) {
            try {
                const snap = await getDoc(doc(db, colecoes[i], id));
                if (!snap.exists()) continue;
                const raw = snap.data() || {};
                if (colecoes[i] === COLECAO_RECIBOS_13_FALLBACK && !itemEhRecibo13(raw)) continue;
                const dados = Object.assign({ id: snap.id, _colecao: colecoes[i] }, raw);
                window.recibos13Encontrados[id] = dados;
                return dados;
            } catch (e) {
                console.warn('leitura 13º em ' + colecoes[i], e);
            }
        }
        return null;
    }

    function ordemColecoesRecibo13(id) {
        const conhecido = window.recibos13Encontrados && window.recibos13Encontrados[id];
        const ordem = [];
        const pref = conhecido && colecaoDocRecibo13(conhecido);
        if (pref && pref !== 'local') ordem.push(pref);
        if (ordem.indexOf(COLECAO_RECIBOS_13) < 0) ordem.push(COLECAO_RECIBOS_13);
        if (ordem.indexOf(COLECAO_RECIBOS_13_FALLBACK) < 0) ordem.push(COLECAO_RECIBOS_13_FALLBACK);
        return ordem;
    }

    async function atualizarDocRecibo13(id, campos) {
        await garantirAuthRecibo13();
        const ordem = ordemColecoesRecibo13(id);
        let ultimo = null;
        for (let i = 0; i < ordem.length; i++) {
            try {
                await updateDoc(doc(db, ordem[i], id), campos);
                if (window.recibos13Encontrados[id]) window.recibos13Encontrados[id]._colecao = ordem[i];
                return ordem[i];
            } catch (e) {
                ultimo = e;
            }
        }
        throw ultimo || new Error('update');
    }

    async function apagarDocRecibo13(id) {
        if (recibo13EhLocal(id)) return;
        await garantirAuthRecibo13();
        const ordem = ordemColecoesRecibo13(id);
        let ok = false;
        for (let i = 0; i < ordem.length; i++) {
            try {
                await deleteDoc(doc(db, ordem[i], id));
                ok = true;
            } catch (_) {}
        }
        if (!ok) throw new Error('delete');
    }

    window.imprimirRecibo13 = async function (id) {
        try {
            let dados = id ? await obterRecibo13PorId(id) : null;
            if (!dados) {
                dados = await criarRecibo13NoSistema();
                if (!dados) return;
            }
            const w = window.open('', '_blank');
            if (!w) return Swal.fire('Atenção', 'O navegador bloqueou a janela de impressão. Permita pop-ups.', 'warning');
            w.document.open();
            w.document.write(htmlDocumentoImpressaoRecibo13(dados));
            w.document.close();
        } catch (e) {
            console.error(e);
            Swal.fire('Erro', 'Não foi possível montar a impressão.', 'error');
        }
    };

    window.baixarPdfRecibo13 = async function (id) {
        Swal.fire({ title: 'Gerando PDF...', allowOutsideClick: false });
        Swal.showLoading();
        try {
            let dados = id ? await obterRecibo13PorId(id) : null;
            if (!dados) {
                dados = await criarRecibo13NoSistema();
                if (!dados) { Swal.close(); return; }
            }
            const pdf = await criarPdfRecibo13Blob(dados);
            const a = document.createElement('a');
            a.href = pdf.url;
            a.download = pdf.nomeArquivo;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(function () { URL.revokeObjectURL(pdf.url); }, 5000);
            Swal.fire('Baixado!', 'O PDF do recibo foi salvo no seu dispositivo.', 'success');
        } catch (e) {
            console.error(e);
            Swal.fire('Erro', 'Falha ao gerar o PDF do recibo.', 'error');
        }
    };

    window.visualizarPdfRecibo13 = async function (id) {
        Swal.fire({ title: 'Gerando PDF...', allowOutsideClick: false });
        Swal.showLoading();
        try {
            const dados = await obterRecibo13PorId(id);
            if (!dados) return Swal.fire('Erro', 'Recibo não encontrado.', 'error');
            const pdf = await criarPdfRecibo13Blob(dados);
            Swal.close();
            const aba = window.open(pdf.url, '_blank');
            if (!aba) return Swal.fire('Atenção', 'O navegador bloqueou a nova aba. Use “Baixar PDF”.', 'warning');
            setTimeout(function () { URL.revokeObjectURL(pdf.url); }, 120000);
        } catch (e) {
            console.error(e);
            Swal.fire('Erro', 'Falha ao abrir o PDF.', 'error');
        }
    };

    window.enviarPdfRecibo13Whats = async function (id) {
        const dados = id ? await obterRecibo13PorId(id) : await criarRecibo13NoSistema();
        if (!dados) return;
        Swal.fire({ title: 'Preparando PDF...', allowOutsideClick: false });
        Swal.showLoading();
        try {
            const pdf = await criarPdfRecibo13Blob(dados);
            const file = new File([pdf.blob], pdf.nomeArquivo, { type: 'application/pdf' });
            const link = linkAssinaturaRecibo13(dados.id);
            const msg = msgWhatsRecibo13(dados, link);
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({ files: [file], title: 'Recibo de 13º', text: msg });
                Swal.close();
                return;
            }
            const a = document.createElement('a');
            a.href = pdf.url;
            a.download = pdf.nomeArquivo;
            document.body.appendChild(a);
            a.click();
            a.remove();
            const tel = (window.listaFuncionarios && window.listaFuncionarios[dados.funcionario_id] && window.listaFuncionarios[dados.funcionario_id].tel) || dados.tel;
            Swal.fire('PDF baixado', 'O arquivo do recibo foi salvo. Abrindo o WhatsApp para enviar junto com o link de assinatura.', 'info').then(function () {
                if (tel) window.open('https://api.whatsapp.com/send?phone=55' + tel + '&text=' + encodeURIComponent(msg), '_blank');
            });
        } catch (e) {
            console.error(e);
            Swal.fire('Erro', 'Falha ao preparar o envio do PDF.', 'error');
        }
    };

    window.reenviarLinkRecibo13 = async function (id) {
        const d = await obterRecibo13PorId(id);
        if (!d) return Swal.fire('Erro', 'Recibo não encontrado.', 'error');
        const link = linkAssinaturaRecibo13(d.id);
        const msgWhats = msgWhatsRecibo13(d, link);
        const funcionario = window.listaFuncionarios && window.listaFuncionarios[d.funcionario_id];
        if (funcionario && funcionario.tel) {
            window.open('https://api.whatsapp.com/send?phone=55' + funcionario.tel + '&text=' + encodeURIComponent(msgWhats), '_blank');
        } else {
            navigator.clipboard.writeText(link);
            Swal.fire('Aviso', 'Sem telefone cadastrado. O link de assinatura foi copiado.', 'info');
        }
    };

    window.excluirRecibo13 = function (id) {
        Swal.fire({
            title: 'Excluir recibo de 13º?',
            text: 'Isso apaga o registro, a assinatura e o anexo salvos.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d9534f',
            confirmButtonText: 'Sim, apagar'
        }).then(async function (result) {
            if (!result.isConfirmed) return;
            try {
                await apagarDocRecibo13(id);
                delete window.recibos13Encontrados[id];
                buscarRecibos13();
                Swal.fire('Excluído!', 'Recibo removido.', 'success');
            } catch (e) {
                Swal.fire('Erro', 'Não foi possível apagar.', 'error');
            }
        });
    };

    window.visualizarRecibo13 = async function (id) {
        const d = await obterRecibo13PorId(id);
        if (!d) return Swal.fire('Erro', 'Recibo não encontrado.', 'error');
        const btnAnexo = d.tem_anexo
            ? '<button type="button" onclick="Swal.close();visualizarAnexoRecibo13(\'' + d.id + '\')" style="margin-top:8px;width:100%;background:#6c757d;color:#fff;border:none;padding:10px;border-radius:8px;font-weight:700;cursor:pointer;">📄 Ver documento anexado</button>'
            : '';
        const result = await Swal.fire({
            title: 'Recibo de 13º',
            width: 640,
            html: '<div style="text-align:left;">' + htmlViaOficialRecibo13(d, 'empresa') + btnAnexo + '</div>',
            showDenyButton: true,
            showCancelButton: true,
            confirmButtonColor: '#217346',
            denyButtonColor: '#25D366',
            cancelButtonColor: '#1a2a43',
            confirmButtonText: '📥 Baixar PDF',
            denyButtonText: '🟢 Enviar PDF',
            cancelButtonText: 'Fechar'
        });
        if (result.isConfirmed) await window.baixarPdfRecibo13(d.id);
        else if (result.isDenied) await window.enviarPdfRecibo13Whats(d.id);
    };

    window.anexarDocumentoRecibo13 = async function (id) {
        const d = await obterRecibo13PorId(id);
        if (!d) return Swal.fire('Erro', 'Recibo não encontrado.', 'error');
        r13AnexoPendente = null;
        const { value: ok } = await Swal.fire({
            title: 'Anexar documento do 13º',
            html: '<p style="font-size:13px;color:#555;text-align:left;margin:0 0 10px;">Foto ou PDF do recibo assinado. Qualidade alta, sem distorcer as letras.</p>'
                + '<input id="r13-anexo-arquivo" type="file" accept="image/*,application/pdf,.pdf" capture="environment" style="width:100%;padding:8px;border:1px solid #d0d7de;border-radius:8px;box-sizing:border-box;">'
                + '<div id="r13-anexo-status" style="margin-top:8px;font-size:12px;color:#1a2a43;font-weight:700;"></div>',
            showCancelButton: true,
            confirmButtonText: 'Salvar anexo',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#1a2a43',
            didOpen: function () {
                const inp = document.getElementById('r13-anexo-arquivo');
                if (!inp) return;
                inp.addEventListener('change', async function () {
                    const file = inp.files && inp.files[0];
                    const st = document.getElementById('r13-anexo-status');
                    r13AnexoPendente = null;
                    if (!file) return;
                    if (st) st.textContent = 'Processando em qualidade alta...';
                    try {
                        if (typeof comprimirArquivoAtestadoParaBase64 !== 'function') throw new Error('sem-compressor');
                        r13AnexoPendente = await comprimirArquivoAtestadoParaBase64(file);
                        if (st) st.textContent = 'Pronto: ' + (r13AnexoPendente.nome || file.name);
                    } catch (e) {
                        console.error(e);
                        const msg = String(e && e.message || '');
                        if (st) st.textContent = '';
                        if (msg === 'pdf-grande' || msg === 'img-grande') {
                            Swal.showValidationMessage('Arquivo grande demais. Tire a foto mais de perto ou comprima o PDF.');
                        } else {
                            Swal.showValidationMessage('Não foi possível ler o arquivo.');
                        }
                    }
                });
            },
            preConfirm: function () {
                if (!r13AnexoPendente || !r13AnexoPendente.dataUrl) {
                    Swal.showValidationMessage('Selecione a foto ou o PDF do recibo.');
                    return false;
                }
                return true;
            }
        });
        if (!ok || !r13AnexoPendente) return;
        try {
            await atualizarDocRecibo13(id, {
                anexo: r13AnexoPendente.dataUrl,
                anexo_tipo: r13AnexoPendente.tipo === 'pdf' ? 'pdf' : 'img',
                anexo_nome: r13AnexoPendente.nome || 'recibo-13',
                tem_anexo: true,
                anexo_em: Date.now()
            });
            if (window.recibos13Encontrados[id]) {
                window.recibos13Encontrados[id].tem_anexo = true;
                window.recibos13Encontrados[id].anexo = r13AnexoPendente.dataUrl;
                window.recibos13Encontrados[id].anexo_tipo = r13AnexoPendente.tipo;
                window.recibos13Encontrados[id].anexo_nome = r13AnexoPendente.nome;
            }
            r13AnexoPendente = null;
            buscarRecibos13();
            Swal.fire('Salvo', 'Documento anexado. Use “Ver documento” para abrir.', 'success');
        } catch (e) {
            console.error(e);
            Swal.fire('Erro', 'Não foi possível salvar o anexo. Se o arquivo for grande, fotografe de novo mais próximo.', 'error');
        }
    };

    window.visualizarAnexoRecibo13 = async function (id) {
        const d = await obterRecibo13PorId(id);
        if (!d || !d.anexo) {
            return Swal.fire('Atenção', 'Este recibo ainda não tem documento anexado.', 'info');
        }
        const titulo = '13º ' + (d.parcela_label || '') + ' — ' + (d.nome || '');
        if (typeof window.abrirVisualizadorDocumento === 'function') {
            window.abrirVisualizadorDocumento(d.anexo, titulo, d.anexo_tipo === 'pdf' ? 'pdf' : 'img');
            return;
        }
        const ehPdf = d.anexo_tipo === 'pdf' || String(d.anexo).indexOf('application/pdf') !== -1;
        Swal.fire({
            title: titulo,
            width: '90%',
            html: ehPdf
                ? '<iframe src="' + d.anexo + '" style="width:100%;height:70vh;border:none;background:#fff;"></iframe>'
                : '<img src="' + d.anexo + '" alt="Documento anexado" style="max-width:100%;height:auto;border-radius:8px;">',
            confirmButtonColor: '#1a2a43',
            confirmButtonText: 'Fechar'
        });
    };

    window.buscarRecibos13 = async function () {
        const funcId = document.getElementById('r13-hist-func') && document.getElementById('r13-hist-func').value;
        const divLista = document.getElementById('lista-recibos-13');
        if (!funcId) return Swal.fire('Atenção', 'Selecione o funcionário.', 'warning');
        if (!divLista) return;
        divLista.innerHTML = 'Carregando...';
        const empresaLogada = getEmpresaGestor();
        try {
            await garantirAuthRecibo13();
            const colecoes = [COLECAO_RECIBOS_13, COLECAO_RECIBOS_13_FALLBACK];
            const arr = [];
            const vistos = {};
            for (let c = 0; c < colecoes.length; c++) {
                try {
                    const snap = await getDocs(query(collection(db, colecoes[c]), where('empresa_id', '==', empresaLogada)));
                    snap.forEach(function (dSnap) {
                        const raw = dSnap.data() || {};
                        if (colecoes[c] === COLECAO_RECIBOS_13_FALLBACK && !itemEhRecibo13(raw)) return;
                        if (vistos[dSnap.id]) return;
                        vistos[dSnap.id] = true;
                        const item = Object.assign({ id: dSnap.id, _colecao: colecoes[c] }, raw);
                        if (String(item.funcionario_id || '') !== String(funcId)) return;
                        arr.push(item);
                        window.recibos13Encontrados[dSnap.id] = item;
                    });
                } catch (errCol) {
                    console.warn('lista 13º em ' + colecoes[c], errCol);
                }
            }
            if (!arr.length) {
                divLista.innerHTML = '<p style="text-align:center;color:#888;">Nenhum recibo de 13º para este funcionário.</p>';
                return;
            }
            arr.sort(function (a, b) { return (b.timestamp || 0) - (a.timestamp || 0); });
            let html = '';
            arr.forEach(function (h) {
                const isAssinado = String(h.status || '').toLowerCase() === 'assinado';
                const corBorda = isAssinado ? '#28a745' : '#f0ad4e';
                const badge = isAssinado ? '✅ ASSINADO' : '⏳ PENDENTE';
                const dataRef = isAssinado
                    ? ('Assinado em: ' + (h.data_assinatura || '') + (h.hora_assinatura ? ' às ' + h.hora_assinatura : ''))
                    : ('Criado em: ' + (h.data_criacao || '') + (h.hora_criacao ? ' às ' + h.hora_criacao : ''));
                html += '<div class="resultado-item" style="border-left-color:' + corBorda + ';background:' + (isAssinado ? '#f8fff9' : '#fff') + ';">'
                    + '<div style="display:flex;justify-content:space-between;align-items:center;">'
                    + '<b style="color:var(--dark-navy);font-size:15px;">' + escapeHtmlBasico(h.parcela_label || rotuloParcela13(h.parcela)) + ' / ' + escapeHtmlBasico(String(h.ano || '')) + '</b>'
                    + '<span style="font-size:10px;font-weight:bold;background:#eef2f5;padding:4px 8px;border-radius:5px;color:' + corBorda + ';">' + badge + '</span>'
                    + '</div>'
                    + '<span style="font-size:12px;color:#555;"><b>Data:</b> ' + escapeHtmlBasico(h.data_pagamento || h.data_criacao || '') + ' &nbsp;|&nbsp; <b>Valor:</b> ' + escapeHtmlBasico(formatarMoeda((parcelasDoRecibo13(h).total))) + ' &nbsp;|&nbsp; ' + escapeHtmlBasico(h.tipo || '') + '</span><br>'
                    + '<span style="font-size:12px;color:#888;">' + escapeHtmlBasico(dataRef) + (h.tem_anexo ? ' · 📎 documento anexado' : '') + '</span>'
                    + '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;">'
                    + '<button type="button" onclick="visualizarRecibo13(\'' + h.id + '\')" style="flex:1;min-width:120px;background:#4285F4;color:#fff;border:none;padding:10px;border-radius:8px;font-size:11px;font-weight:bold;cursor:pointer;">👁️ VER RECIBO</button>'
                    + '<button type="button" onclick="baixarPdfRecibo13(\'' + h.id + '\')" style="flex:1;min-width:120px;background:#217346;color:#fff;border:none;padding:10px;border-radius:8px;font-size:11px;font-weight:bold;cursor:pointer;">📥 PDF</button>'
                    + '<button type="button" onclick="enviarPdfRecibo13Whats(\'' + h.id + '\')" style="flex:1;min-width:120px;background:#25D366;color:#fff;border:none;padding:10px;border-radius:8px;font-size:11px;font-weight:bold;cursor:pointer;">🟢 ENVIAR PDF</button>'
                    + (h.tem_anexo
                        ? '<button type="button" onclick="visualizarAnexoRecibo13(\'' + h.id + '\')" style="flex:1;min-width:120px;background:#1a2a43;color:#fff;border:none;padding:10px;border-radius:8px;font-size:11px;font-weight:bold;cursor:pointer;">📄 VER DOCUMENTO</button>'
                        : '<button type="button" onclick="anexarDocumentoRecibo13(\'' + h.id + '\')" style="flex:1;min-width:120px;background:#6c757d;color:#fff;border:none;padding:10px;border-radius:8px;font-size:11px;font-weight:bold;cursor:pointer;">📎 ANEXAR DOCUMENTO</button>')
                    + (isAssinado
                        ? ''
                        : '<button type="button" onclick="reenviarLinkRecibo13(\'' + h.id + '\')" style="flex:1;min-width:120px;background:#25D366;color:#fff;border:none;padding:10px;border-radius:8px;font-size:11px;font-weight:bold;cursor:pointer;">🟢 REENVIAR LINK</button>')
                    + '<button type="button" onclick="imprimirRecibo13(\'' + h.id + '\')" style="flex:1;min-width:120px;background:#1a2a43;color:#fff;border:none;padding:10px;border-radius:8px;font-size:11px;font-weight:bold;cursor:pointer;">🖨️ IMPRIMIR</button>'
                    + (h.tem_anexo ? '<button type="button" onclick="anexarDocumentoRecibo13(\'' + h.id + '\')" style="flex:1;min-width:120px;background:#eef2f5;color:#1a2a43;border:1px solid #1a2a43;padding:10px;border-radius:8px;font-size:11px;font-weight:bold;cursor:pointer;">🔄 TROCAR ANEXO</button>' : '')
                    + '<button type="button" onclick="excluirRecibo13(\'' + h.id + '\')" style="flex:1;min-width:110px;background:#d9534f;color:#fff;border:none;padding:10px;border-radius:8px;font-size:11px;font-weight:bold;cursor:pointer;">🗑️ APAGAR</button>'
                    + '</div></div>';
            });
            divLista.innerHTML = html;
        } catch (e) {
            console.error(e);
            divLista.innerHTML = '<p style="text-align:center;color:#d9534f;">Erro ao buscar recibos de 13º.</p>';
        }
    };

    function resizeCanvasDecimo() {
        const canvas = document.getElementById('signature-pad-decimo');
        if (!canvas) return;
        let data = null;
        if (signaturePadDecimo && !signaturePadDecimo.isEmpty()) data = signaturePadDecimo.toData();
        const ratio = Math.max(window.devicePixelRatio || 1, 1);
        canvas.width = canvas.offsetWidth * ratio;
        canvas.height = canvas.offsetHeight * ratio;
        canvas.getContext('2d').scale(ratio, ratio);
        if (signaturePadDecimo) {
            signaturePadDecimo.clear();
            if (data) signaturePadDecimo.fromData(data);
        }
    }
    window.addEventListener('resize', resizeCanvasDecimo);
    window.addEventListener('orientationchange', function () { setTimeout(resizeCanvasDecimo, 200); });

    window.limparAssinaturaRecibo13 = function () {
        if (signaturePadDecimo) signaturePadDecimo.clear();
    };

    async function carregarRecibo13ParaAssinatura(id) {
        recibo13AssinaturaIdAtual = id;
        const tela = document.getElementById('tela-assinatura-decimo');
        if (!tela) return;
        try {
            const dadosLidos = await obterRecibo13PorId(id);
            if (!dadosLidos) {
                tela.innerHTML = '<h3 style="text-align:center;color:#d9534f;padding:40px;">Link inválido.</h3>';
                return;
            }
            const dados = dadosLidos;
            if (String(dados.status || '').toLowerCase() === 'assinado') {
                tela.innerHTML = '<div style="text-align:center;padding:40px;"><img src="https://i.postimg.cc/zDRJMSTn/69420f5a-5b80-457e-8146-00485162d7f2.jpg" style="max-width:150px;margin-bottom:20px;"><h3 style="color:#28a745;">✅ Recibo de 13º já assinado!</h3></div>';
                return;
            }
            const layout = document.getElementById('r13-f-layout');
            if (layout) layout.innerHTML = htmlViaOficialRecibo13(Object.assign({ id: id }, dados), 'funcionario');
            if (dados.empresa_id && typeof atualizarLogoInterface === 'function') atualizarLogoInterface(dados.empresa_id);
            setTimeout(function () {
                const canvas = document.getElementById('signature-pad-decimo');
                if (canvas && window.SignaturePad) {
                    signaturePadDecimo = new window.SignaturePad(canvas, { penColor: '#1a2a43', minWidth: 0.5, maxWidth: 1.5 });
                    resizeCanvasDecimo();
                }
            }, 400);
        } catch (e) {
            console.error(e);
            Swal.fire('Erro', 'Não foi possível carregar o recibo de 13º.', 'error');
        }
    }
    window.carregarRecibo13ParaAssinatura = carregarRecibo13ParaAssinatura;

    window.confirmarAssinaturaRecibo13 = async function () {
        const id = recibo13AssinaturaIdAtual || new URLSearchParams(window.location.search).get('recibo13');
        if (!id) return Swal.fire('Erro', 'Link inválido.', 'error');
        if (!signaturePadDecimo || signaturePadDecimo.isEmpty()) {
            return Swal.fire('Atenção', 'Assine no quadro em branco antes de confirmar.', 'warning');
        }
        const btn = document.getElementById('btnAssinarDecimo');
        if (btn) {
            btn.innerText = '⏳ A GUARDAR...';
            btn.disabled = true;
        }
        try {
            const agora = agoraBr();
            await atualizarDocRecibo13(id, {
                assinatura: signaturePadDecimo.toDataURL('image/png'),
                status: 'assinado',
                data_assinatura: agora.data,
                hora_assinatura: agora.hora,
                timestamp_assinatura: agora.ts
            });
            const tela = document.getElementById('tela-assinatura-decimo');
            if (tela) {
                tela.innerHTML = '<div style="text-align:center;padding:40px;"><img src="https://i.postimg.cc/zDRJMSTn/69420f5a-5b80-457e-8146-00485162d7f2.jpg" style="max-width:150px;margin-bottom:20px;"><h3 style="color:#1a2a43;">✅ Recibo de 13º assinado!</h3><p style="color:#666;font-size:13px;">Sua assinatura foi salva no sistema.</p></div>';
            }
        } catch (e) {
            console.error(e);
            Swal.fire('Erro', 'Não foi possível salvar a assinatura. Tente de novo no Wi-Fi.', 'error');
            if (btn) {
                btn.innerText = 'CONFIRMAR E ASSINAR';
                btn.disabled = false;
            }
        }
    };

    const btnGerarRecibo13El = document.getElementById('btnGerarRecibo13');
    if (btnGerarRecibo13El) btnGerarRecibo13El.onclick = async function () {
        const btn = btnGerarRecibo13El;
        const txt = btn.innerText;
        btn.innerText = '⏳ GERANDO...';
        btn.disabled = true;
        try {
            const criado = await criarRecibo13NoSistema();
            if (!criado) return;
            await oferecerEnvioRecibo13(criado);
            const hist = document.getElementById('r13-hist-func');
            if (hist) hist.value = criado.funcionario_id;
            if (typeof buscarRecibos13 === 'function') buscarRecibos13();
        } catch (e) {
            console.error(e);
            Swal.fire('Erro', 'Falha ao gerar o recibo de 13º. Confira os dados e tente de novo.', 'error');
        } finally {
            btn.innerText = txt;
            btn.disabled = false;
        }
    };

    const btnImprimirRecibo13El = document.getElementById('btnImprimirRecibo13');
    if (btnImprimirRecibo13El) btnImprimirRecibo13El.onclick = async function () {
        const btn = btnImprimirRecibo13El;
        const txt = btn.innerText;
        btn.innerText = '⏳ PREPARANDO...';
        btn.disabled = true;
        try {
            await window.imprimirRecibo13();
        } finally {
            btn.innerText = txt;
            btn.disabled = false;
        }
    };

    const btnBaixarPdfRecibo13El = document.getElementById('btnBaixarPdfRecibo13');
    if (btnBaixarPdfRecibo13El) btnBaixarPdfRecibo13El.onclick = async function () {
        const btn = btnBaixarPdfRecibo13El;
        const txt = btn.innerText;
        btn.innerText = '⏳ GERANDO PDF...';
        btn.disabled = true;
        try {
            await window.baixarPdfRecibo13();
        } finally {
            btn.innerText = txt;
            btn.disabled = false;
        }
    };

    const selFunc13 = document.getElementById('r13-func-select');
    if (selFunc13) {
        selFunc13.addEventListener('change', function () {
            const hist = document.getElementById('r13-hist-func');
            if (hist && selFunc13.value) hist.value = selFunc13.value;
            window.atualizarPreviewRecibo13();
        });
    }

    preencherAnoRecibo13();
    window.atualizarPreviewRecibo13();
