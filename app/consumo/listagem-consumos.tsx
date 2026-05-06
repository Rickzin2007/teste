import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useState, useCallback } from 'react';
import { API_ROUTES, apiFetch } from '../../services/api';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
  Modal,
  FlatList,
} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppTheme } from '../../contexts/ThemeContext';

type ConsumoItem = {
  id: number;
  tipo: string;
  valor: number;
  dataConsumo: string;
  dataRegistro: string;
  dataApi?: string;
  idMeta?: number | null;
  metaObjetivo?: string | null;
  metaValorLimite?: string | null;
  metaDataFinal?: string | null;
};

type MetaOption = {
  id: number;
  objetivo: string;
  valorLimite: string;
  dataFinal: string;
  valorNumero: number;
};
type Usuario = {
  id?: number | string;
  nome?: string;
  email?: string;
  fotoPerfil?: string | null;
};

type TipoConsumo = 'geral' | 'água' | 'energia' | 'combustível' | 'gás';

type Dica = {
  icon: string;
  titulo: string;
  texto: string;
  cor: string;
  bgColor: string;
  borderColor: string;
};

const dicasPorTipo: Record<TipoConsumo, Dica[]> = {
  geral: [
    {
      icon: '🌿',
      titulo: 'Registre seus consumos',
      texto: 'Acompanhar seus gastos é o primeiro passo para economizar e preservar o meio ambiente.',
      cor: '#6EE86A',
      bgColor: 'rgba(110,232,106,0.08)',
      borderColor: 'rgba(110,232,106,0.20)',
    },
    {
      icon: '♻️',
      titulo: 'Reduza o desperdício',
      texto: 'Pequenas mudanças de hábito podem reduzir seu gasto mensal em até 25%.',
      cor: '#6EE86A',
      bgColor: 'rgba(110,232,106,0.08)',
      borderColor: 'rgba(110,232,106,0.20)',
    },
    {
      icon: '📊',
      titulo: 'Compare seus gastos',
      texto: 'Use os gráficos para identificar em qual mês você gastou mais e ajuste seus hábitos.',
      cor: '#6EE86A',
      bgColor: 'rgba(110,232,106,0.08)',
      borderColor: 'rgba(110,232,106,0.20)',
    },
  ],
  água: [
    {
      icon: '💧',
      titulo: 'Reduza no banho',
      texto: 'Banhos de até 5 minutos podem economizar até 40 litros de água por dia.',
      cor: '#5BC4F5',
      bgColor: 'rgba(91,196,245,0.10)',
      borderColor: 'rgba(91,196,245,0.22)',
    },
    {
      icon: '🚿',
      titulo: 'Feche a torneira',
      texto: 'Fechar a torneira ao escovar os dentes poupa até 12 litros por minuto.',
      cor: '#5BC4F5',
      bgColor: 'rgba(91,196,245,0.10)',
      borderColor: 'rgba(91,196,245,0.22)',
    },
  ],
  energia: [
    {
      icon: '⚡',
      titulo: 'Desligue o stand-by',
      texto: 'Aparelhos em stand-by consomem até 12% da energia da sua conta mensal.',
      cor: '#F5E030',
      bgColor: 'rgba(245,224,48,0.08)',
      borderColor: 'rgba(245,224,48,0.20)',
    },
    {
      icon: '💡',
      titulo: 'Troque para LED',
      texto: 'Lâmpadas LED consomem até 80% menos energia que as incandescentes.',
      cor: '#F5E030',
      bgColor: 'rgba(245,224,48,0.08)',
      borderColor: 'rgba(245,224,48,0.20)',
    },
  ],
  combustível: [
    {
      icon: '⛽',
      titulo: 'Calibre os pneus',
      texto: 'Pneus com pressão correta reduzem o consumo de combustível em até 8%.',
      cor: '#F5B731',
      bgColor: 'rgba(245,183,49,0.10)',
      borderColor: 'rgba(245,183,49,0.22)',
    },
    {
      icon: '🚗',
      titulo: 'Evite acelerações',
      texto: 'Acelerações bruscas aumentam o consumo de combustível em até 40%.',
      cor: '#F5B731',
      bgColor: 'rgba(245,183,49,0.10)',
      borderColor: 'rgba(245,183,49,0.22)',
    },
  ],
  gás: [
    {
      icon: '🔥',
      titulo: 'Tampe as panelas',
      texto: 'Cozinhar com a panela tampada reduz o tempo de preparo e economiza até 30% de gás.',
      cor: '#FF8C42',
      bgColor: 'rgba(255,140,66,0.10)',
      borderColor: 'rgba(255,140,66,0.22)',
    },
    {
      icon: '🍳',
      titulo: 'Chama adequada',
      texto: 'Use sempre a chama no tamanho certo para a panela.',
      cor: '#FF8C42',
      bgColor: 'rgba(255,140,66,0.10)',
      borderColor: 'rgba(255,140,66,0.22)',
    },
  ],
};

const tiposDica: { key: TipoConsumo; label: string; cor: string }[] = [
  { key: 'geral', label: '🌿 Geral', cor: '#6EE86A' },
  { key: 'água', label: '💧 Água', cor: '#5BC4F5' },
  { key: 'energia', label: '⚡ Energia', cor: '#F5E030' },
  { key: 'combustível', label: '⛽ Combustível', cor: '#F5B731' },
  { key: 'gás', label: '🔥 Gás', cor: '#FF8C42' },
];

const tipoConfig: Record<
  string,
  { icon: string; cor: string; bgColor: string; borderColor: string }
> = {
  combustível: {
    icon: '⛽',
    cor: '#F5B731',
    bgColor: 'rgba(245,183,49,0.12)',
    borderColor: 'rgba(245,183,49,0.22)',
  },
  gasolina: {
    icon: '⛽',
    cor: '#F5B731',
    bgColor: 'rgba(245,183,49,0.12)',
    borderColor: 'rgba(245,183,49,0.22)',
  },
  água: {
    icon: '💧',
    cor: '#5BC4F5',
    bgColor: 'rgba(91,196,245,0.12)',
    borderColor: 'rgba(91,196,245,0.22)',
  },
  energia: {
    icon: '⚡',
    cor: '#F5E030',
    bgColor: 'rgba(245,224,48,0.10)',
    borderColor: 'rgba(245,224,48,0.20)',
  },
  gás: {
    icon: '🔥',
    cor: '#FF8C42',
    bgColor: 'rgba(255,140,66,0.10)',
    borderColor: 'rgba(255,140,66,0.22)',
  },
};

function formatarDiaMes(dataApi: string) {
  if (!dataApi) return '';
  const somenteData = dataApi.split('T')[0];
  const partes = somenteData.split('-');
  if (partes.length !== 3) return '';
  const [ano, mes, dia] = partes;
  return `${dia}/${mes}`;
}


function normalizarTipoConsumo(item: any): string {
  const bruto = String(
    item?.unidade ??
      item?.tipo ??
      item?.tipo_consumo ??
      item?.categoria ??
      item?.tipo_recurso ??
      'consumo'
  )
    .trim()
    .toLowerCase();

  const mapa: Record<string, string> = {
    l: 'água',
    litro: 'água',
    litros: 'água',
    água: 'água',
    agua: 'água',
    m3: 'água',
    'm³': 'água',
    kwh: 'energia',
    energia: 'energia',
    luz: 'energia',
    m3g: 'gás',
    gas: 'gás',
    gás: 'gás',
    combustivel: 'combustível',
    combustível: 'combustível',
    gasolina: 'combustível',
    etanol: 'combustível',
    diesel: 'combustível',
    alcool: 'combustível',
    álcool: 'combustível',
  };

  if (mapa[bruto]) return mapa[bruto];
  if (bruto === 'desconhecido' || bruto === 'undefined' || bruto === 'null') return 'consumo';
  return bruto;
}

function getTipoConfig(tipo: string) {
  return (
    tipoConfig[tipo?.toLowerCase()] ?? {
      icon: '📦',
      cor: '#6EE86A',
      bgColor: 'rgba(110,232,106,0.10)',
      borderColor: 'rgba(110,232,106,0.20)',
    }
  );
}

function fmtBRL(v: number) {
  return `R$${v.toFixed(2).replace('.', ',')}`;
}

function formatarDataLista(dataApi: string) {
  if (!dataApi) return 'Sem data';
  if (dataApi.includes('/')) return dataApi;
  const somenteData = dataApi.split('T')[0];
  const partes = somenteData.split('-');
  if (partes.length !== 3) return 'Sem data';
  const [ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
}

function pegarDataHojeBr() {
  const hoje = new Date();
  const dia = String(hoje.getDate()).padStart(2, '0');
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const ano = hoje.getFullYear();
  return `${dia}/${mes}/${ano}`;
}

async function pegarDatasRegistroLocais() {
  const salvo = await AsyncStorage.getItem('datas_registro_consumos');
  return salvo ? JSON.parse(salvo) : {};
}

async function salvarDataRegistroLocal(id: number, dataIso: string) {
  const datas = await pegarDatasRegistroLocais();
  if (!datas[id]) {
    datas[id] = dataIso;
    await AsyncStorage.setItem('datas_registro_consumos', JSON.stringify(datas));
  }
}

async function pegarMetasAssociadasLocais() {
  const salvo = await AsyncStorage.getItem('metas_associadas_consumos');
  return salvo ? JSON.parse(salvo) : {};
}

async function salvarMetaAssociadaLocal(idConsumo: number, idMeta: number | null) {
  const associacoes = await pegarMetasAssociadasLocais();

  if (idMeta === null) {
    delete associacoes[idConsumo];
  } else {
    associacoes[idConsumo] = idMeta;
  }

  await AsyncStorage.setItem('metas_associadas_consumos', JSON.stringify(associacoes));
}

function pegarIdMeta(meta: any) {
  if (!meta) return null;
  const id = Number(meta.id_metas ?? meta.id ?? meta.meta_id ?? meta.id_meta ?? meta.metas_id);
  return Number.isFinite(id) && id > 0 ? id : null;
}

function pegarIdMetaDoConsumo(consumo: any) {
  const id = Number(
    consumo?.id_meta ??
      consumo?.id_metas ??
      consumo?.meta_id ??
      consumo?.idMeta ??
      consumo?.meta?.id_metas ??
      consumo?.meta?.id ??
      consumo?.metas?.id_metas ??
      consumo?.metas?.id
  );

  return Number.isFinite(id) && id > 0 ? id : null;
}

function formatarValorApi(valor: any) {
  const numero = Number(valor || 0);
  return numero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarDataMeta(data: string) {
  if (!data) return 'Sem data';
  if (data.includes('/')) return data;
  const partes = data.split('T')[0].split('-');
  if (partes.length !== 3) return data;
  const [ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
}

function montarRotaAtualizarConsumo(id: number) {
  const consumoRoutes: any = API_ROUTES.CONSUMO as any;

  if (typeof consumoRoutes.ATUALIZAR === 'function') return consumoRoutes.ATUALIZAR(id);
  if (typeof consumoRoutes.EDITAR === 'function') return consumoRoutes.EDITAR(id);
  if (typeof consumoRoutes.UPDATE === 'function') return consumoRoutes.UPDATE(id);
  if (typeof consumoRoutes.ALTERAR === 'function') return consumoRoutes.ALTERAR(id);

  return `/consumos/${id}`;
}

export default function ListagemConsumos() {
  const router = useRouter();
  const { theme, modoClaro } = useAppTheme();
  const styles = criarStyles(theme, modoClaro);

  const [menuAberto, setMenuAberto] = useState(false);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [consumos, setConsumos] = useState<ConsumoItem[]>([]);
  const [metas, setMetas] = useState<MetaOption[]>([]);
  const [modalMetasAberto, setModalMetasAberto] = useState(false);
  const [consumoParaAssociar, setConsumoParaAssociar] = useState<ConsumoItem | null>(null);
  const [associandoMeta, setAssociandoMeta] = useState(false);
  const [tipoSelecionado, setTipoSelecionado] = useState<TipoConsumo>('geral');
  const [dicaIndex, setDicaIndex] = useState(0);
  const [itemAberto, setItemAberto] = useState<number | null>(null);
  const [modoSelecao, setModoSelecao] = useState(false);
  const [selecionados, setSelecionados] = useState<number[]>([]);
  const [excluindoSelecionados, setExcluindoSelecionados] = useState(false);
  const [modalConfirmarExclusao, setModalConfirmarExclusao] = useState(false);

  function toggleItem(id: number) {
    if (itemAberto === id) {
      setItemAberto(null);
    } else {
      setItemAberto(id);
    }
  }

  function alternarModoSelecao() {
    setModoSelecao((atual) => !atual);
    setSelecionados([]);
  }

  function alternarSelecaoConsumo(id: number) {
    setSelecionados((atuais) =>
      atuais.includes(id)
        ? atuais.filter((itemId) => itemId !== id)
        : [...atuais, id]
    );
  }

  function selecionarOuLimparTodos() {
    if (selecionados.length === consumos.length) {
      setSelecionados([]);
      return;
    }

    setSelecionados(consumos.map((item) => item.id));
  }

  useFocusEffect(
    useCallback(() => {
      async function carregarTela() {
        carregarUsuario();
        const metasCarregadas = await carregarMetas();
        await carregarConsumos(metasCarregadas);
      }

      carregarTela();
    }, [])
  );

  async function carregarUsuario() {
    try {
      const usuarioSalvo = await AsyncStorage.getItem('usuario');
      if (usuarioSalvo) {
        const usuarioLocal = JSON.parse(usuarioSalvo);
        setUsuario({
          id: usuarioLocal.id || usuarioLocal.id_usuario || usuarioLocal.usuario_id,
          nome: usuarioLocal.nome || usuarioLocal.name || 'Usuário',
          email: usuarioLocal.email || 'usuario@email.com',
          fotoPerfil: usuarioLocal.fotoPerfil || null,
        });
      }
    } catch (error) {
      console.log('ERRO AO CARREGAR USUÁRIO NO MENU:', error);
    }
  }

  async function buscarIdUsuario() {
    const idDireto =
      (await AsyncStorage.getItem('id_usuario')) ||
      (await AsyncStorage.getItem('usuario_id')) ||
      (await AsyncStorage.getItem('user_id'));

    if (idDireto) return Number(idDireto);

    const usuarioSalvo = await AsyncStorage.getItem('usuario');
    if (usuarioSalvo) {
      const usuario = JSON.parse(usuarioSalvo);
      return Number(
        usuario.id_usuario ||
          usuario.usuario_id ||
          usuario.id ||
          usuario.user_id ||
          usuario.id_user
      );
    }

    return null;
  }


  async function carregarMetas() {
    try {
      const idUsuario = await buscarIdUsuario();
      if (!idUsuario) return [];

      const dados = await apiFetch(`${API_ROUTES.METAS.LISTAR}?id_usuario=${idUsuario}`);

      const lista: MetaOption[] = Array.isArray(dados)
        ? dados
            .map((item: any) => {
              const id = pegarIdMeta(item);
              const valorNumero = Number(item.valor_limit ?? item.valorLimite ?? 0);

              return {
                id: id || 0,
                objetivo: item.objetivo || 'Sem objetivo',
                valorLimite: formatarValorApi(valorNumero),
                dataFinal: formatarDataMeta(item.data_meta || item.dataFinal || ''),
                valorNumero,
              };
            })
            .filter((item: MetaOption) => item.id > 0)
            .sort((a: MetaOption, b: MetaOption) => a.valorNumero - b.valorNumero)
        : [];

      setMetas(lista);
      return lista;
    } catch (error) {
      console.log('ERRO AO CARREGAR METAS PARA ASSOCIAÇÃO:', error);
      setMetas([]);
      return [];
    }
  }


  async function carregarConsumos(metasCarregadas: MetaOption[] = metas) {
    try {
      const idUsuario = await buscarIdUsuario();

      if (!idUsuario) {
        Alert.alert('Erro', 'Usuário não encontrado. Faça login novamente.');
        return;
      }

      const dados = await apiFetch(`${API_ROUTES.CONSUMO.LISTAR}?id_usuario=${idUsuario}`);
      const datasLocais = await pegarDatasRegistroLocais();
      const associacoesLocais = await pegarMetasAssociadasLocais();

      console.log('DADOS DA API:', dados);

      const lista = await Promise.all(
        (dados || []).map(async (item: any) => {
          const id = Number(item.id_consumos ?? item.id ?? item.consumo_id);

          if (!datasLocais[id]) {
            await salvarDataRegistroLocal(id, new Date().toISOString());
          }

          const datasAtualizadas = await pegarDatasRegistroLocais();
          const idMetaApi = pegarIdMetaDoConsumo(item);
          const idMetaLocal = associacoesLocais[id] ? Number(associacoesLocais[id]) : null;
          const idMeta = idMetaApi || idMetaLocal;
          const metaEncontrada = idMeta
            ? metasCarregadas.find((meta) => Number(meta.id) === Number(idMeta))
            : null;

          return {
            id,
            tipo: normalizarTipoConsumo(item),
            valor: Number(item.valor ?? item.gasto ?? item.valor_consumo ?? 0),
            dataApi: item.data ?? item.data_consumo ?? item.data_registro ?? '',
            dataConsumo: formatarDataLista(item.data ?? item.data_consumo ?? item.data_registro ?? ''),
            dataRegistro: formatarDataLista(datasAtualizadas[id]),
            idMeta,
            metaObjetivo:
              metaEncontrada?.objetivo ??
              item.meta?.objetivo ??
              item.metas?.objetivo ??
              item.objetivo_meta ??
              null,
            metaValorLimite:
              metaEncontrada?.valorLimite ??
              (item.meta?.valor_limit ? formatarValorApi(item.meta.valor_limit) : null) ??
              (item.metas?.valor_limit ? formatarValorApi(item.metas.valor_limit) : null),
            metaDataFinal:
              metaEncontrada?.dataFinal ??
              (item.meta?.data_meta ? formatarDataMeta(item.meta.data_meta) : null) ??
              (item.metas?.data_meta ? formatarDataMeta(item.metas.data_meta) : null),
          };
        })
      );

      setConsumos(lista);
    } catch (error: any) {
      console.log('Erro ao carregar consumos:', error);
      Alert.alert(
        'Erro ao carregar consumos',
        error?.data?.detail || error?.message || 'Não foi possível carregar.'
      );
    }
  }

  async function removerDataRegistroLocal(id: number) {
    const datas = await pegarDatasRegistroLocais();
    delete datas[id];
    await AsyncStorage.setItem('datas_registro_consumos', JSON.stringify(datas));
  }

  async function removerDadosLocaisDosConsumos(ids: number[]) {
    const datas = await pegarDatasRegistroLocais();
    const associacoes = await pegarMetasAssociadasLocais();

    ids.forEach((id) => {
      delete datas[id];
      delete associacoes[id];
    });

    await AsyncStorage.setItem('datas_registro_consumos', JSON.stringify(datas));
    await AsyncStorage.setItem('metas_associadas_consumos', JSON.stringify(associacoes));
  }

  async function excluirSelecionados() {
    if (selecionados.length === 0 || excluindoSelecionados) return;

    try {
      setExcluindoSelecionados(true);
      const idsParaExcluir = [...selecionados];

      const resultados = await Promise.allSettled(
        idsParaExcluir.map(async (id) => {
          await apiFetch(API_ROUTES.CONSUMO.DELETAR(id), {
            method: 'DELETE',
          });

          return id;
        })
      );

      const idsExcluidos = resultados
        .filter((resultado): resultado is PromiseFulfilledResult<number> => resultado.status === 'fulfilled')
        .map((resultado) => resultado.value);

      const idsComErro = resultados
        .filter((resultado): resultado is PromiseRejectedResult => resultado.status === 'rejected')
        .map((_, index) => idsParaExcluir[index]);

      if (idsExcluidos.length > 0) {
        await removerDadosLocaisDosConsumos(idsExcluidos);

        setConsumos((prev) =>
          prev.filter((item) => !idsExcluidos.includes(item.id))
        );

        setSelecionados((prev) =>
          prev.filter((id) => !idsExcluidos.includes(id))
        );
      }

      if (idsComErro.length === 0) {
        setModalConfirmarExclusao(false);
        setSelecionados([]);
        setModoSelecao(false);
        setItemAberto(null);
        Alert.alert('Sucesso', 'Os consumos selecionados foram excluídos.');
        return;
      }

      Alert.alert(
        'Alguns consumos não foram excluídos',
        `${idsExcluidos.length} consumo(s) foram excluídos. ${idsComErro.length} consumo(s) não puderam ser removidos do backend.`
      );
    } catch (error: any) {
      console.log('ERRO AO EXCLUIR SELECIONADOS:', error);
      Alert.alert(
        'Erro ao excluir selecionados',
        error?.data?.detail || error?.message || 'Não foi possível excluir os consumos selecionados.'
      );
    } finally {
      setExcluindoSelecionados(false);
    }
  }

  function confirmarExcluirSelecionados() {
    if (selecionados.length === 0) {
      Alert.alert('Atenção', 'Selecione pelo menos um consumo para excluir.');
      return;
    }

    setModalConfirmarExclusao(true);
  }

  async function confirmarExcluir(id: number) {
    try {
      await apiFetch(API_ROUTES.CONSUMO.DELETAR(id), {
        method: 'DELETE',
      });
      await removerDadosLocaisDosConsumos([id]);
      setSelecionados((prev) => prev.filter((itemId) => itemId !== id));
      setConsumos((prev) => prev.filter((item) => item.id !== id));
      Alert.alert('Sucesso', 'Consumo excluído.');
    } catch (error: any) {
      console.log('ERRO DELETE:', error);
      Alert.alert(
        'Erro ao excluir',
        error?.data?.detail || error?.message || 'Não foi possível excluir.'
      );
    }
  }


  function abrirModalAssociarMeta(consumo: ConsumoItem) {
    setConsumoParaAssociar(consumo);
    setModalMetasAberto(true);
  }

  async function associarMetaAoConsumo(meta: MetaOption | null) {
    if (!consumoParaAssociar) return;

    try {
      setAssociandoMeta(true);

      const idMeta = meta ? meta.id : null;

      await salvarMetaAssociadaLocal(consumoParaAssociar.id, idMeta);


      // A API atual retornou erro 422 no PUT e 405 no PATCH para atualizar consumo.
      // Por isso a associação é salva localmente no app, na mesma chave que a Home lê.
      // Assim evitamos erro no console e a Home atualiza o progresso da meta ao voltar para ela.

      setConsumos((anteriores) =>
        anteriores.map((item) =>
          item.id === consumoParaAssociar.id
            ? {
                ...item,
                idMeta,
                metaObjetivo: meta?.objetivo ?? null,
                metaValorLimite: meta?.valorLimite ?? null,
                metaDataFinal: meta?.dataFinal ?? null,
              }
            : item
        )
      );

      setModalMetasAberto(false);
      setConsumoParaAssociar(null);

      Alert.alert(
        'Meta associada! 🎯',
        meta
          ? `O consumo agora está ligado à meta "${meta.objetivo}".`
          : 'A meta foi removida deste consumo.'
      );
    } catch (error: any) {
      console.log('ERRO AO ASSOCIAR META:', error);

      const idMeta = meta ? meta.id : null;
      setConsumos((anteriores) =>
        anteriores.map((item) =>
          item.id === consumoParaAssociar.id
            ? {
                ...item,
                idMeta,
                metaObjetivo: meta?.objetivo ?? null,
                metaValorLimite: meta?.valorLimite ?? null,
                metaDataFinal: meta?.dataFinal ?? null,
              }
            : item
        )
      );

      setModalMetasAberto(false);
      setConsumoParaAssociar(null);

      Alert.alert(
        'Associação salva no app',
        'A meta apareceu no consumo. Se ela não aparecer na Home, confira se sua API possui rota para editar consumo e salvar id_meta no banco.'
      );
    } finally {
      setAssociandoMeta(false);
    }
  }

  const dicasDoTipo = dicasPorTipo[tipoSelecionado];
  const dicaAtual = dicasDoTipo[dicaIndex % dicasDoTipo.length];

  function proximaDica() {
    setDicaIndex((prev) => prev + 1);
  }

  const totalValor = consumos.reduce((s, c) => s + c.valor, 0);

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient
        colors={[
          theme.colors.backgroundTop,
          theme.colors.backgroundMid,
          theme.colors.backgroundBottom,
        ]}
        style={styles.container}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* HEADER — igual ao de análise */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.logoCircle}>
                <MaterialCommunityIcons name="leaf" size={22} color={theme.colors.accent} />
              </View>
              <View>
                <Text style={styles.headerBrand}>ECO CONTROL</Text>
                <Text style={styles.headerSub}>Listagem de consumos</Text>
              </View>
            </View>

            {/* circleButton — mesmo estilo da tela de análise */}
            <TouchableOpacity
              style={styles.circleButton}
              onPress={() => setMenuAberto(true)}
            >
              <Feather name="menu" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.topRow}>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={18} color={theme.colors.accent} />
              <Text style={styles.backText}>Voltar</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Registros</Text>
              <Text style={styles.statValue}>{consumos.length}</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Total gasto</Text>
              <Text style={[styles.statValue, { fontSize: 16 }]}>
                {fmtBRL(totalValor)}
              </Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Média</Text>
              <Text style={[styles.statValue, { fontSize: 16 }]}>
                {consumos.length > 0 ? fmtBRL(totalValor / consumos.length) : 'R$0,00'}
              </Text>
            </View>
          </View>

          <View style={styles.dicasCard}>
            <View style={styles.dicasHeaderRow}>
              <Text style={styles.dicasTitle}>💡 Dicas para economizar</Text>
              <TouchableOpacity style={styles.proximaDicaBtn} onPress={proximaDica}>
                <Ionicons name="refresh" size={13} color={theme.colors.accent} />
                <Text style={styles.proximaDicaText}>Outra dica</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              nestedScrollEnabled
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.dicasTabsContent}
              style={styles.dicasTabsScroll}
            >
              {tiposDica.map((t) => {
                const ativo = tipoSelecionado === t.key;
                return (
                  <TouchableOpacity
                    key={t.key}
                    style={[
                      styles.dicaTab,
                      ativo && {
                        backgroundColor: t.cor + '22',
                        borderColor: t.cor + '66',
                      },
                    ]}
                    onPress={() => {
                      setTipoSelecionado(t.key);
                      setDicaIndex(0);
                    }}
                  >
                    <Text
                      style={[
                        styles.dicaTabText,
                        ativo && { color: t.cor, fontWeight: '800' },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View
              style={[
                styles.dicaConteudo,
                {
                  backgroundColor: dicaAtual.bgColor,
                  borderColor: dicaAtual.borderColor,
                },
              ]}
            >
              <Text style={styles.dicaEmoji}>{dicaAtual.icon}</Text>
              <View style={styles.dicaTextoWrap}>
                <Text style={[styles.dicaTitulo, { color: dicaAtual.cor }]}>
                  {dicaAtual.titulo}
                </Text>
                <Text style={styles.dicaTexto}>{dicaAtual.texto}</Text>
              </View>
            </View>
          </View>

          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Seus Consumos</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>
                {consumos.length} {consumos.length === 1 ? 'item' : 'itens'}
              </Text>
            </View>
          </View>

          {consumos.length > 0 && (
            <View style={styles.selectionActionsRow}>
              <TouchableOpacity
                style={[
                  styles.selectionButton,
                  modoSelecao && styles.selectionButtonActive,
                ]}
                activeOpacity={0.85}
                onPress={alternarModoSelecao}
              >
                <Feather
                  name={modoSelecao ? 'x-circle' : 'check-square'}
                  size={15}
                  color={modoSelecao ? '#FF8A8A' : theme.colors.accent}
                />
                <Text
                  style={[
                    styles.selectionButtonText,
                    modoSelecao && styles.selectionButtonTextCancel,
                  ]}
                >
                  {modoSelecao ? 'Cancelar' : 'Selecionar'}
                </Text>
              </TouchableOpacity>

              {modoSelecao && (
                <>
                  <TouchableOpacity
                    style={styles.selectionButton}
                    activeOpacity={0.85}
                    onPress={selecionarOuLimparTodos}
                  >
                    <Feather
                      name={selecionados.length === consumos.length ? 'square' : 'check-circle'}
                      size={15}
                      color={theme.colors.accent}
                    />
                    <Text style={styles.selectionButtonText}>
                      {selecionados.length === consumos.length ? 'Limpar' : 'Todos'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.deleteSelectedButton,
                      selecionados.length === 0 && styles.deleteSelectedButtonDisabled,
                    ]}
                    activeOpacity={0.85}
                    disabled={selecionados.length === 0 || excluindoSelecionados}
                    onPress={confirmarExcluirSelecionados}
                  >
                    <Ionicons name="trash-outline" size={15} color="#FFFFFF" />
                    <Text style={styles.deleteSelectedButtonText}>
                      {excluindoSelecionados
                        ? 'Excluindo...'
                        : `Excluir (${selecionados.length})`}
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

          <View style={styles.listWrapper}>
            {consumos.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>📭</Text>
                <Text style={styles.emptyTitle}>Nenhum consumo registrado</Text>
                <Text style={styles.emptyText}>
                  Assim que você registrar um consumo, ele aparecerá aqui.
                </Text>
              </View>
            ) : (
              consumos.map((item) => {
                const cfg = getTipoConfig(item.tipo);
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.consumoCard}
                    activeOpacity={0.9}
                    onPress={() =>
                      modoSelecao
                        ? alternarSelecaoConsumo(item.id)
                        : toggleItem(item.id)
                    }
                  >
                    <View style={styles.cardHeaderBar}>
                      <View style={styles.cardTipoWrap}>
                        {modoSelecao && (
                          <TouchableOpacity
                            style={[
                              styles.checkBoxSelecao,
                              selecionados.includes(item.id) && styles.checkBoxSelecaoAtivo,
                            ]}
                            activeOpacity={0.85}
                            onPress={(event) => {
                              event.stopPropagation();
                              alternarSelecaoConsumo(item.id);
                            }}
                          >
                            {selecionados.includes(item.id) && (
                              <Feather name="check" size={14} color="#103221" />
                            )}
                          </TouchableOpacity>
                        )}

                        <View
                          style={[
                            styles.tipoIconBox,
                            {
                              backgroundColor: cfg.bgColor,
                              borderColor: cfg.borderColor,
                            },
                          ]}
                        >
                          <Text style={styles.tipoEmoji}>{cfg.icon}</Text>
                        </View>
                        <Text style={[styles.tipoLabel, { color: cfg.cor }]}>
                          {(item.tipo || 'Consumo').charAt(0).toUpperCase() + (item.tipo || 'Consumo').slice(1)}
                        </Text>
                      </View>

                      <Feather
                        name={itemAberto === item.id ? 'chevron-up' : 'chevron-down'}
                        size={20}
                        color="#7AAF90"
                      />
                    </View>

                    <View style={styles.cardBody}>
                      <View style={styles.valorSection}>
                        <Text style={styles.valorLabel}>Valor gasto</Text>
                        <Text style={styles.valorNum}>{fmtBRL(item.valor)}</Text>
                      </View>

                      <TouchableOpacity
                        style={styles.deleteButton}
                        activeOpacity={0.75}
                        onPress={(event) => {
                          event.stopPropagation();
                          confirmarExcluir(item.id);
                        }}
                      >
                        <Ionicons name="trash-outline" size={14} color="#FF8A8A" />
                        <Text style={styles.deleteButtonText}>Excluir</Text>
                      </TouchableOpacity>
                    </View>

                    {itemAberto === item.id && (
                      <View style={styles.boxDetalhe}>
                        <Text style={styles.textDetalhe}>
                          🕒 Registrado em: {item.dataRegistro}
                        </Text>

                        {item.metaObjetivo && (
                          <View style={styles.metaAssociadaBox}>
                            <View style={styles.metaAssociadaHeader}>
                              <Feather name="target" size={14} color={theme.colors.accent} />
                              <Text style={styles.metaAssociadaTitulo}>Meta associada</Text>
                            </View>
                            <Text style={styles.metaAssociadaObjetivo}>{item.metaObjetivo}</Text>
                            <Text style={styles.metaAssociadaInfo}>
                              Limite: {item.metaValorLimite || 'Não informado'}
                              {item.metaDataFinal ? ` • Até ${item.metaDataFinal}` : ''}
                            </Text>
                          </View>
                        )}
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </ScrollView>

        {/* BOTTOM NAV — idêntico ao de análise */}
        <View style={styles.bottomNav}>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push('/(tabs)/home')}
          >
            <Ionicons name="home-outline" size={20} color={theme.colors.textSoft} />
            <Text style={styles.navText}>Início</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItemActive}>
            <Ionicons name="bar-chart" size={20} color={theme.colors.accent} />
            <Text style={styles.navTextActive}>Consumo</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navCenterButton}
            onPress={() => router.push('/consumo/registro-consumo')}
          >
            <Feather name="plus" size={26} color={theme.colors.buttonText} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push('/metas' as any)}
          >
            <Feather name="target" size={20} color={theme.colors.textSoft} />
            <Text style={styles.navText}>Metas</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push('/documento' as any)}
          >
            <MaterialCommunityIcons name="file-upload-outline" size={20} color={theme.colors.textSoft} />
            <Text style={styles.navText}>Arquivo</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <Modal
        visible={modalMetasAberto}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setModalMetasAberto(false);
          setConsumoParaAssociar(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalDismissArea}
            activeOpacity={1}
            onPress={() => {
              setModalMetasAberto(false);
              setConsumoParaAssociar(null);
            }}
          />

          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />

            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <View style={styles.modalHeaderIcon}>
                  <Feather name="target" size={18} color={theme.colors.accent} />
                </View>
                <View>
                  <Text style={styles.modalTitle}>Associar meta</Text>
                  <Text style={styles.modalSubtitle} numberOfLines={1}>
                    {consumoParaAssociar
                      ? `${consumoParaAssociar.tipo} • ${fmtBRL(consumoParaAssociar.valor)}`
                      : 'Selecione uma meta'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => {
                  setModalMetasAberto(false);
                  setConsumoParaAssociar(null);
                }}
              >
                <Feather name="x" size={20} color={theme.colors.textSoft} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalDivider} />

            <TouchableOpacity
              style={[
                styles.metaModalItem,
                !consumoParaAssociar?.idMeta && styles.metaModalItemActive,
              ]}
              disabled={associandoMeta}
              onPress={() => associarMetaAoConsumo(null)}
            >
              <View style={styles.metaModalItemLeft}>
                <View style={[styles.metaModalIconBox, { backgroundColor: 'rgba(199,214,206,0.10)', borderColor: 'rgba(199,214,206,0.18)' }]}>
                  <Feather name="x-circle" size={16} color={theme.colors.textSoft} />
                </View>
                <Text style={[styles.metaModalItemTitle, { color: '#8AADA0' }]}>Sem meta associada</Text>
              </View>
              {!consumoParaAssociar?.idMeta && (
                <View style={styles.metaModalCheck}>
                  <Feather name="check" size={14} color={theme.colors.accent} />
                </View>
              )}
            </TouchableOpacity>

            {metas.length === 0 ? (
              <View style={styles.metaModalEmpty}>
                <MaterialCommunityIcons name="target" size={40} color="rgba(110,232,106,0.20)" />
                <Text style={styles.metaModalEmptyTitle}>Nenhuma meta cadastrada</Text>
                <Text style={styles.metaModalEmptyText}>
                  Crie uma meta na aba Metas para associar aos seus consumos.
                </Text>
              </View>
            ) : (
              <FlatList
                data={metas}
                keyExtractor={(item) => String(item.id)}
                style={styles.metaModalList}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                  const ativo = Number(consumoParaAssociar?.idMeta) === Number(item.id);

                  return (
                    <TouchableOpacity
                      style={[styles.metaModalItem, ativo && styles.metaModalItemActive]}
                      disabled={associandoMeta}
                      onPress={() => associarMetaAoConsumo(item)}
                    >
                      <View style={styles.metaModalItemLeft}>
                        <View
                          style={[
                            styles.metaModalIconBox,
                            ativo && {
                              backgroundColor: 'rgba(122,244,108,0.14)',
                              borderColor: 'rgba(122,244,108,0.30)',
                            },
                          ]}
                        >
                          <Feather name="target" size={16} color={ativo ? '#7AF46C' : '#C7D6CE'} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.metaModalItemTitle, ativo && { color: '#F1FFF0' }]} numberOfLines={1}>
                            {item.objetivo}
                          </Text>
                          <Text style={styles.metaModalItemSub}>
                            {item.valorLimite} • Até {item.dataFinal}
                          </Text>
                        </View>
                      </View>

                      {ativo && (
                        <View style={styles.metaModalCheck}>
                          <Feather name="check" size={14} color={theme.colors.accent} />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </View>
        </View>
      </Modal>

      <Modal
        visible={modalConfirmarExclusao}
        transparent
        animationType="fade"
        onRequestClose={() => setModalConfirmarExclusao(false)}
      >
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmBox}>
            <View style={styles.confirmIconBox}>
              <Ionicons name="trash-outline" size={30} color="#FFFFFF" />
            </View>

            <Text style={styles.confirmTitle}>Excluir consumos?</Text>

            <Text style={styles.confirmText}>
              Você selecionou {selecionados.length}{' '}
              {selecionados.length === 1 ? 'consumo' : 'consumos'}.
              Essa ação não poderá ser desfeita.
            </Text>

            <View style={styles.confirmButtonsRow}>
              <TouchableOpacity
                style={styles.confirmCancelButton}
                activeOpacity={0.85}
                disabled={excluindoSelecionados}
                onPress={() => setModalConfirmarExclusao(false)}
              >
                <Text style={styles.confirmCancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmDeleteButton}
                activeOpacity={0.85}
                disabled={excluindoSelecionados}
                onPress={excluirSelecionados}
              >
                <Text style={styles.confirmDeleteText}>
                  {excluindoSelecionados ? 'Excluindo...' : 'Excluir'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <MenuLateralPerfil
        aberto={menuAberto}
        fechar={() => setMenuAberto(false)}
        usuario={usuario}
        router={router}
      />
    </SafeAreaView>
  );
}

function MenuLateralPerfil({
  aberto,
  fechar,
  usuario,
  router,
}: {
  aberto: boolean;
  fechar: () => void;
  usuario: Usuario | null;
  router: ReturnType<typeof useRouter>;
}) {
  const { theme, modoClaro } = useAppTheme();
  const styles = criarStyles(theme, modoClaro);

  async function sair() {
    await AsyncStorage.clear();
    router.replace('/(auth)/login');
  }

  if (!aberto) return null;

  return (
    <View style={styles.menuOverlay}>
      <TouchableOpacity style={styles.menuAreaFechar} activeOpacity={1} onPress={fechar} />

      <View style={styles.menuContainer}>
        <View style={styles.menuHeader}>
          <View style={styles.menuAvatar}>
            {usuario?.fotoPerfil ? (
              <Image source={{ uri: usuario.fotoPerfil }} style={styles.menuAvatarImage} />
            ) : (
              <MaterialCommunityIcons name="leaf" size={26} color={theme.colors.accent} />
            )}
          </View>

          <View style={styles.menuUserInfo}>
            <Text style={styles.menuNome}>{usuario?.nome || 'Usuário'}</Text>
          </View>

          <TouchableOpacity onPress={fechar} style={styles.menuCloseButton}>
            <Feather name="x" size={22} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => {
            fechar();
            router.push('/configuracoes' as any);
          }}
        >
          <Feather name="settings" size={20} color={theme.colors.textSoft} />
          <Text style={styles.menuItemText}>Configurações</Text>
        </TouchableOpacity>

        <View style={styles.menuSpacer} />

        <TouchableOpacity style={styles.menuSair} onPress={sair}>
          <Feather name="log-out" size={18} color="#FF6B4A" />
          <Text style={styles.menuSairText}>Sair</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function criarStyles(theme: any, modoClaro: boolean) {
  return StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.backgroundBottom,
  },

  container: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 150,
  },

  // ── HEADER ── igual ao de análise
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16, // era 14 → agora 16, igual à análise
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  logoCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: modoClaro ? 'rgba(31,174,75,0.10)' : 'rgba(120,255,140,0.08)',
    borderWidth: 1,
    borderColor: theme.colors.cardBorder, // era 0.16 → agora 0.20, igual à análise
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  headerBrand: {
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.6,
  },

  headerSub: {
    color: theme.colors.accent,
    fontSize: 14,
    marginTop: 2,
  },

  // circleButton — mesmo nome e estilo da tela de análise (era menuButton)
  circleButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: modoClaro ? '#FFFFFF' : 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── BACK BUTTON ──
  topRow: {
    marginBottom: 14,
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: modoClaro ? 'rgba(31,174,75,0.08)' : 'rgba(110,232,106,0.08)',
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },

  backText: {
    color: theme.colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },

  // ── STATS ──
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },

  statCard: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    padding: 12,
    gap: 4,
  },

  statLabel: {
    color: theme.colors.textSoft,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },

  statValue: {
    color: theme.colors.accent,
    fontSize: 20,
    fontWeight: '800',
  },

  // ── DICAS ──
  dicasCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    padding: 14,
    marginBottom: 18,
  },

  dicasHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  dicasTitle: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '800',
  },

  proximaDicaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: modoClaro ? 'rgba(31,174,75,0.08)' : 'rgba(110,232,106,0.08)',
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },

  proximaDicaText: {
    color: theme.colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },

  dicasTabsScroll: {
    marginTop: 10,
    marginBottom: 14,
    maxWidth: '100%',
  },

  dicasTabsContent: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 70,
  },

  dicaTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: modoClaro ? 'rgba(16,50,33,0.04)' : 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
  },

  dicaTabText: {
    color: theme.colors.textSoft,
    fontSize: 12,
    fontWeight: '600',
  },

  dicaConteudo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },

  dicaEmoji: {
    fontSize: 26,
    marginTop: 2,
  },

  dicaTextoWrap: {
    flex: 1,
    gap: 4,
  },

  dicaTitulo: {
    fontSize: 14,
    fontWeight: '800',
  },

  dicaTexto: {
    color: theme.colors.textSoft,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
  },

  // ── SECTION HEADER ──
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  sectionTitle: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '800',
  },

  countBadge: {
    backgroundColor: modoClaro ? 'rgba(31,174,75,0.10)' : 'rgba(110,232,106,0.12)',
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },

  countBadgeText: {
    color: theme.colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },

  selectionActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
  },

  selectionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: modoClaro ? 'rgba(31,174,75,0.08)' : 'rgba(110,232,106,0.08)',
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  selectionButtonActive: {
    backgroundColor: 'rgba(255,107,107,0.10)',
    borderColor: 'rgba(255,107,107,0.24)',
  },

  selectionButtonText: {
    color: theme.colors.accent,
    fontSize: 12,
    fontWeight: '800',
  },

  selectionButtonTextCancel: {
    color: '#FF8A8A',
  },

  deleteSelectedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E73535',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  deleteSelectedButtonDisabled: {
    opacity: 0.45,
  },

  deleteSelectedButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },

  // ── LISTA ──
  listWrapper: {
    gap: 12,
  },

  consumoCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    overflow: 'hidden',
  },

  checkBoxSelecao: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    backgroundColor: modoClaro ? 'rgba(16,50,33,0.04)' : 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  checkBoxSelecaoAtivo: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },

  cardHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(110,232,106,0.08)',
  },

  cardTipoWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  tipoIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tipoEmoji: {
    fontSize: 16,
  },

  tipoLabel: {
    fontSize: 15,
    fontWeight: '800',
  },

  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },

  valorSection: {
    gap: 2,
  },

  valorLabel: {
    color: theme.colors.textSoft,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },

  valorNum: {
    color: theme.colors.accent,
    fontSize: 22,
    fontWeight: '800',
  },

  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(224,64,64,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(224,64,64,0.28)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },

  deleteButtonText: {
    color: '#FF8A8A',
    fontSize: 13,
    fontWeight: '700',
  },

  boxDetalhe: {
    marginHorizontal: 12,
    marginTop: 10,
    marginBottom: 24,
    padding: 14,
    borderRadius: 15,
    backgroundColor: modoClaro ? 'rgba(16,50,33,0.05)' : 'rgba(0,0,0,0.22)',
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
  },

  textDetalhe: {
    color: theme.colors.text,
    fontSize: 12,
    marginBottom: 5,
  },


  metaAssociadaBox: {
    marginTop: 10,
    borderRadius: 12,
    backgroundColor: modoClaro ? 'rgba(31,174,75,0.08)' : 'rgba(122,244,108,0.08)',
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    padding: 12,
  },

  metaAssociadaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 5,
  },

  metaAssociadaTitulo: {
    color: theme.colors.accent,
    fontSize: 12,
    fontWeight: '800',
  },

  metaAssociadaObjetivo: {
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 3,
  },

  metaAssociadaInfo: {
    color: theme.colors.textSoft,
    fontSize: 11,
    fontWeight: '600',
  },

  metaAssociadaBoxVazia: {
    marginTop: 10,
    borderRadius: 12,
    backgroundColor: modoClaro ? 'rgba(16,50,33,0.04)' : 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    padding: 12,
  },

  metaAssociadaVaziaTexto: {
    color: theme.colors.textSoft,
    fontSize: 12,
    fontWeight: '600',
  },

  associarMetaButton: {
    height: 42,
    borderRadius: 14,
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },

  associarMetaButtonText: {
    color: '#103221',
    fontSize: 13,
    fontWeight: '900',
  },

  // ── MODAL DE METAS ──
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.60)',
    justifyContent: 'flex-end',
  },

  modalDismissArea: {
    flex: 1,
  },

  modalSheet: {
    backgroundColor: theme.colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: theme.colors.cardBorder,
    paddingHorizontal: 16,
    paddingBottom: 34,
    maxHeight: '75%',
  },

  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(110,232,106,0.25)',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 16,
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },

  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 10,
  },

  modalHeaderIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(122,244,108,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(122,244,108,0.20)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalTitle: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '800',
  },

  modalSubtitle: {
    color: theme.colors.textSoft,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },

  modalCloseButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: modoClaro ? 'rgba(16,50,33,0.06)' : 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalDivider: {
    height: 1,
    backgroundColor: 'rgba(110,232,106,0.10)',
    marginBottom: 10,
  },

  metaModalList: {
    marginTop: 4,
  },

  metaModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(110,232,106,0.07)',
  },

  metaModalItemActive: {
    backgroundColor: 'rgba(122,244,108,0.06)',
    borderRadius: 14,
    paddingHorizontal: 10,
    marginHorizontal: -10,
  },

  metaModalItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
    gap: 12,
  },

  metaModalIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(199,214,206,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(199,214,206,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  metaModalItemTitle: {
    color: theme.colors.textSoft,
    fontSize: 14,
    fontWeight: '700',
  },

  metaModalItemSub: {
    color: theme.colors.textSoft,
    fontSize: 11,
    marginTop: 2,
  },

  metaModalCheck: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(122,244,108,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(122,244,108,0.30)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  metaModalEmpty: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 10,
  },

  metaModalEmptyTitle: {
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: '800',
  },

  metaModalEmptyText: {
    color: theme.colors.textSoft,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },

  emptyCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    borderStyle: 'dashed',
    padding: 36,
    alignItems: 'center',
    gap: 10,
  },

  emptyIcon: {
    fontSize: 38,
    marginBottom: 4,
  },

  emptyTitle: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },

  emptyText: {
    color: theme.colors.textSoft,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },


  confirmOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },

  confirmBox: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    padding: 20,
    alignItems: 'center',
  },

  confirmIconBox: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#E73535',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  confirmTitle: {
    color: theme.colors.text,
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 8,
  },

  confirmText: {
    color: theme.colors.textSoft,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 18,
  },

  confirmButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },

  confirmCancelButton: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: modoClaro ? 'rgba(16,50,33,0.08)' : 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },

  confirmCancelText: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '800',
  },

  confirmDeleteButton: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#E73535',
    alignItems: 'center',
    justifyContent: 'center',
  },

  confirmDeleteText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },

  // ── BOTTOM NAV — idêntico ao de análise ──
  bottomNav: {
  position: 'absolute',
  left: 18,
  right: 18,
  bottom: 14,
  height: 68,
  borderRadius: 24,
  backgroundColor: theme.colors.card,
  borderWidth: 1,
  borderColor: theme.colors.cardBorder,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-around',
},

  navItem: {
    width: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },

  navItemActive: {
    width: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },

  navCenterButton: {
  width: 56,
  height: 56,
  borderRadius: 28,
  backgroundColor: theme.colors.accent,
  alignItems: 'center',
  justifyContent: 'center',
  marginTop: -6,
},

  navText: {
    color: theme.colors.textSoft,
    fontSize: 10,
    marginTop: 2,
  },

  navTextActive: {
    color: theme.colors.accent,
    fontSize: 10,
    fontWeight: '800',
    marginTop: 2,
  },

  // ── MENU LATERAL ──
  menuOverlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    zIndex: 50,
  },

  menuAreaFechar: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },

  menuContainer: {
    width: '68%',
    height: '100%',
    backgroundColor: theme.colors.card,
    paddingTop: 36,
    paddingHorizontal: 18,
    paddingBottom: 28,
  },

  menuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },

  menuAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(120,255,140,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(120,255,140,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    overflow: 'hidden',
  },

  menuAvatarImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },

  menuUserInfo: {
    flex: 1,
  },

  menuNome: {
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: '900',
  },

  menuEmail: {
    color: '#B8C6BE',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },

  menuCloseButton: {
    padding: 4,
  },

  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },

  menuItemText: {
    color: theme.colors.textSoft,
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 12,
  },

  menuSpacer: {
    flex: 1,
  },

  menuSair: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },

  menuSairText: {
    color: '#FF6B4A',
    fontSize: 15,
    fontWeight: '800',
    marginLeft: 10,
  },
  });
}