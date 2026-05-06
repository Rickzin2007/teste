import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_ROUTES, apiFetch } from '../../services/api';
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  Alert,
  Image,
  Modal,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { useAppTheme } from '../../contexts/ThemeContext';

const unidadesConsumo = [
  { label: 'l', display: 'L', descricao: 'Litros (Água)', icon: 'water-outline', color: '#6EDBFF' },
  { label: 'm3', display: 'm³', descricao: 'Metro cúbico (Água)', icon: 'water-outline', color: '#6EDBFF' },
  { label: 'kwh', display: 'kWh', descricao: 'Quilowatt-hora', icon: 'flash-outline', color: '#FFD84D' },
  { label: 'm3g', display: 'm³g', descricao: 'Metro cúbico (Gás)', icon: 'flame-outline', color: '#FF7A59' },
  { label: 'combustivel', display: 'Combustível', descricao: 'Gasto com combustível', icon: 'car-outline', color: '#FFB84D' },
] as const;

type Usuario = {
  nome?: string;
  email?: string;
  fotoPerfil?: string | null;
};

type MetaOption = {
  id: number;
  objetivo: string;
  valorLimite: string;
  dataFinal: string;
};

async function pegarMetasConcluidasLocais() {
  const salvo = await AsyncStorage.getItem('metas_concluidas');
  return salvo ? JSON.parse(salvo) : [];
}

export default function RegistroConsumo() {
  const router = useRouter();
  const { theme, modoClaro } = useAppTheme();
  const styles = criarStyles(theme, modoClaro);

  const [menuAberto, setMenuAberto] = useState(false);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [unidade, setUnidade] = useState('l');
  const [valor, setValor] = useState('');
  const [data, setData] = useState('');
  const [abrirTipos, setAbrirTipos] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState(false);
  const [carregandoRegistro, setCarregandoRegistro] = useState(false);
  const [dataSelecionada, setDataSelecionada] = useState(new Date());

  const [metas, setMetas] = useState<MetaOption[]>([]);
  const [metaSelecionada, setMetaSelecionada] = useState<MetaOption | null>(null);

  const [modalMetasAberto, setModalMetasAberto] = useState(false);
  const [modalCalendarioAberto, setModalCalendarioAberto] = useState(false);

  useEffect(() => {
    carregarUsuario();
    carregarMetas();
  }, []);

  async function carregarUsuario() {
    try {
      const usuarioSalvo = await AsyncStorage.getItem('usuario');
      if (usuarioSalvo) {
        const usuarioLocal = JSON.parse(usuarioSalvo);
        setUsuario({
          nome: usuarioLocal.nome || usuarioLocal.name || 'Usuário',
          email: usuarioLocal.email || 'usuario@email.com',
          fotoPerfil: usuarioLocal.fotoPerfil || null,
        });
      }
    } catch (error) {
      console.log('ERRO AO CARREGAR USUÁRIO NO MENU:', error);
    }
  }

  async function carregarMetas() {
    try {
      const usuarioId =
        (await AsyncStorage.getItem('usuario_id')) ||
        (await AsyncStorage.getItem('id_usuario')) ||
        (await AsyncStorage.getItem('user_id'));

      if (!usuarioId) return;

      const dados = await apiFetch(
        `${API_ROUTES.METAS.LISTAR}?id_usuario=${usuarioId}`
      );

      const metasConcluidas = await pegarMetasConcluidasLocais();
      const metasConcluidasNumericas = metasConcluidas.map(Number);

      const lista: MetaOption[] = (dados || [])
        .filter((item: any) => {
          const id = Number(
            item.id_metas ?? item.id ?? item.meta_id ?? item.id_meta ?? item.metas_id ?? 0
          );
          return id && !metasConcluidasNumericas.includes(Number(id));
        })
        .map((item: any) => {
          const id = Number(
            item.id_metas ?? item.id ?? item.meta_id ?? item.id_meta ?? item.metas_id
          );
          const numero = Number(item.valor_limit || 0);
          const valorFmt = numero.toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL',
          });

          let dataFmt = '';
          if (item.data_meta) {
            const d = new Date(item.data_meta);
            dataFmt = Number.isNaN(d.getTime())
              ? item.data_meta
              : d.toLocaleDateString('pt-BR');
          }

          return {
            id,
            objetivo: item.objetivo || 'Sem objetivo',
            valorLimite: valorFmt,
            dataFinal: dataFmt,
          };
        })
        .sort((a, b) => {
          const valorA = Number(a.valorLimite.replace(/[^0-9,]/g, '').replace(',', '.')) || 0;
          const valorB = Number(b.valorLimite.replace(/[^0-9,]/g, '').replace(',', '.')) || 0;
          return valorA - valorB;
        });

      setMetas(lista);
    } catch (error) {
      console.log('ERRO AO CARREGAR METAS:', error);
    }
  }

  function selecionarUnidade(novaUnidade: string) {
    setUnidade(novaUnidade);
    setAbrirTipos(false);
  }

  function formatarData(dataValor: Date) {
    const dia = String(dataValor.getDate()).padStart(2, '0');
    const mes = String(dataValor.getMonth() + 1).padStart(2, '0');
    const ano = dataValor.getFullYear();
    return `${dia}/${mes}/${ano}`;
  }

  function formatarDataWebParaBr(valorData: string) {
    if (!valorData) return '';
    const [ano, mes, dia] = valorData.split('-');
    return `${dia}/${mes}/${ano}`;
  }

  function formatarMoeda(texto: string) {
    const numeros = texto.replace(/\D/g, '');
    if (!numeros) return '';
    const valorNumerico = Number(numeros) / 100;
    return valorNumerico.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function formatarDataBrParaWeb(valorBr: string) {
    if (!valorBr || valorBr.length !== 10) return '';
    const [dia, mes, ano] = valorBr.split('/');
    return `${ano}-${mes}-${dia}`;
  }

  function formatarDataBrParaISO(dataStr: string) {
    const [dia, mes, ano] = dataStr.split('/');
    return `${ano}-${mes}-${dia}`;
  }

  async function buscarIdUsuario() {
    const idDireto =
      (await AsyncStorage.getItem('id_usuario')) ||
      (await AsyncStorage.getItem('usuario_id')) ||
      (await AsyncStorage.getItem('user_id'));

    if (idDireto) return Number(idDireto);

    const usuarioSalvo = await AsyncStorage.getItem('usuario');
    if (usuarioSalvo) {
      const u = JSON.parse(usuarioSalvo);
      return Number(u.id_usuario || u.usuario_id || u.id || u.user_id);
    }

    return null;
  }

  async function registrarConsumo() {
    if (carregandoRegistro) return;

    if (!unidade || !valor) {
      Alert.alert('Preencha a unidade e o valor');
      return;
    }

    try {
      setCarregandoRegistro(true);

      const idUsuario = await buscarIdUsuario();

      if (!idUsuario) {
        Alert.alert('Usuário não encontrado. Faça login novamente.');
        setCarregandoRegistro(false);
        return;
      }

      const valorNumerico = Number(valor.replace(/\./g, '').replace(',', '.'));

      await apiFetch(API_ROUTES.CONSUMO.CRIAR, {
        method: 'POST',
        body: JSON.stringify({
          valor: valorNumerico,
          unidade,
          data: formatarDataBrParaISO(data),
          id_usuario: Number(idUsuario),
          id_meta: metaSelecionada ? metaSelecionada.id : null,
        }),
      });

      setMensagemSucesso(true);

      setTimeout(() => {
        setMensagemSucesso(false);
        setValor('');
        setData('');
        setMetaSelecionada(null);
        setCarregandoRegistro(false);
        router.replace('/(tabs)/home');
      }, 1200);
    } catch (error: any) {
      console.log('ERRO COMPLETO:', error);
      setCarregandoRegistro(false);
      Alert.alert(JSON.stringify(error?.data || error?.message || error, null, 2));
    }
  }

  const unidadeSelecionada =
    unidadesConsumo.find((item) => item.label === unidade) || unidadesConsumo[0];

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
        {mensagemSucesso && (
          <View style={styles.successToast}>
            <View style={styles.successToastIcon}>
              <Feather name="check" size={22} color="#103221" />
            </View>

            <View style={styles.successToastTextWrap}>
              <Text style={styles.successToastTitle}>
                Consumo cadastrado com sucesso!
              </Text>
              <Text style={styles.successToastSubtitle}>
                Seu registro foi salvo no Eco Control.
              </Text>
            </View>

            <MaterialCommunityIcons
              name="leaf"
              size={28}
              color="rgba(16,50,33,0.35)"
            />
          </View>
        )}

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.logoCircle}>
                <MaterialCommunityIcons
                  name="leaf"
                  size={22}
                  color={theme.colors.accent}
                />
              </View>

              <View>
                <Text style={styles.headerBrand}>ECO CONTROL</Text>
                <Text style={styles.headerTitle}>Registro de consumos</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.menuButton}
              onPress={() => setMenuAberto(true)}
            >
              <Feather name="menu" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.mainCard}>
            <View style={styles.formHeaderCard}>
              <View style={styles.formHeaderIcon}>
                <Ionicons
                  name="document-text-outline"
                  size={30}
                  color={theme.colors.accent}
                />
              </View>

              <Text style={styles.formHeaderText}>
                Registre um{'\n'}
                <Text style={styles.formHeaderHighlight}>consumo:</Text>
              </Text>
            </View>

            <View style={styles.formCard}>
              <Text style={styles.label}>Unidade:</Text>

              <View style={styles.dropdownWrapper}>
                <TouchableOpacity
                  style={styles.dropdownButton}
                  activeOpacity={0.9}
                  onPress={() => setAbrirTipos(!abrirTipos)}
                >
                  <View style={styles.dropdownLeft}>
                    <Ionicons
                      name={unidadeSelecionada.icon}
                      size={20}
                      color={unidadeSelecionada.color}
                    />

                    <Text style={styles.dropdownText}>
                      {unidadeSelecionada.display}
                    </Text>
                  </View>

                  <Feather
                    name={abrirTipos ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={theme.colors.text}
                  />
                </TouchableOpacity>

                {abrirTipos && (
                  <View style={styles.dropdownMenu}>
                    {unidadesConsumo.map((item) => (
                      <TouchableOpacity
                        key={item.label}
                        style={styles.dropdownItem}
                        onPress={() => selecionarUnidade(item.label)}
                      >
                        <Ionicons name={item.icon} size={19} color={item.color} />

                        <View>
                          <Text style={styles.dropdownItemText}>
                            {item.display}
                          </Text>

                          <Text style={styles.dropdownItemDescription}>
                            {item.descricao}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              <Text style={styles.label}>Valor:</Text>

              <View style={styles.inputBox}>
                <Text style={styles.inputPrefix}>R$</Text>

                <TextInput
                  value={valor}
                  onChangeText={(texto) => setValor(formatarMoeda(texto))}
                  placeholder="0,00"
                  placeholderTextColor={theme.colors.placeholder}
                  keyboardType="numeric"
                  style={styles.input}
                />
              </View>

              <Text style={styles.label}>Data:</Text>

              {Platform.OS === 'web' ? (
                <View style={styles.inputBox}>
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={theme.colors.accent}
                    style={styles.inputIcon}
                  />

                  <input
                    type="date"
                    max={new Date().toISOString().split('T')[0]}
                    value={formatarDataBrParaWeb(data)}
                    onChange={(e) => {
                      setData(formatarDataWebParaBr((e.target as HTMLInputElement).value));
                    }}
                    style={{
                      flex: 1,
                      background: 'transparent',
                      border: 'none',
                      outline: 'none',
                      color: theme.colors.text,
                      fontSize: '15px',
                    }}
                  />
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.inputBox}
                  activeOpacity={0.9}
                  onPress={() => setModalCalendarioAberto(true)}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={theme.colors.accent}
                    style={styles.inputIcon}
                  />

                  <Text
                    style={[
                      styles.input,
                      { color: data ? theme.colors.text : theme.colors.placeholder },
                    ]}
                  >
                    {data || 'Selecione uma data'}
                  </Text>

                  <Feather name="calendar" size={18} color={theme.colors.text} />
                </TouchableOpacity>
              )}

              <Text style={styles.label}>
                Meta associada:{' '}
                <Text style={styles.labelOptional}>(opcional)</Text>
              </Text>

              <TouchableOpacity
                style={[
                  styles.metaSelectButton,
                  metaSelecionada && styles.metaSelectButtonActive,
                ]}
                activeOpacity={0.9}
                onPress={() => setModalMetasAberto(true)}
              >
                <View style={styles.dropdownLeft}>
                  <Feather
                    name="target"
                    size={18}
                    color={metaSelecionada ? theme.colors.accent : theme.colors.textSoft}
                  />

                  <Text
                    style={[
                      styles.dropdownText,
                      {
                        color: metaSelecionada
                          ? theme.colors.text
                          : theme.colors.textSoft,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {metaSelecionada
                      ? metaSelecionada.objetivo
                      : 'Nenhuma meta selecionada'}
                  </Text>
                </View>

                <Feather name="chevron-right" size={18} color={theme.colors.text} />
              </TouchableOpacity>

              {metaSelecionada && (
                <View style={styles.metaBadge}>
                  <View style={styles.metaBadgeLeft}>
                    <View style={styles.metaBadgeIconCircle}>
                      <Feather name="target" size={14} color={theme.colors.accent} />
                    </View>

                    <View>
                      <Text style={styles.metaBadgeTitle} numberOfLines={1}>
                        {metaSelecionada.objetivo}
                      </Text>

                      <Text style={styles.metaBadgeSub}>
                        Limite: {metaSelecionada.valorLimite} • Até{' '}
                        {metaSelecionada.dataFinal}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => setMetaSelecionada(null)}
                    style={styles.metaBadgeRemove}
                  >
                    <Feather name="x" size={15} color={theme.colors.textSoft} />
                  </TouchableOpacity>
                </View>
              )}

              <TouchableOpacity
                style={[
                  styles.registerButton,
                  carregandoRegistro && styles.registerButtonLoading,
                ]}
                onPress={registrarConsumo}
                disabled={carregandoRegistro}
                activeOpacity={0.85}
              >
                {carregandoRegistro ? (
                  <View style={styles.loadingButtonContent}>
                    <ActivityIndicator size="small" color={theme.colors.buttonText} />
                    <Text style={styles.registerButtonText}>Registrando...</Text>
                  </View>
                ) : (
                  <Text style={styles.registerButtonText}>Registrar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomNav}>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push('/(tabs)/home')}
          >
            <Ionicons name="home-outline" size={20} color={theme.colors.textSoft} />
            <Text style={styles.navText}>Início</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push('/consumo/analise-consumos')}
          >
            <Ionicons name="bar-chart-outline" size={20} color={theme.colors.textSoft} />
            <Text style={styles.navText}>Consumo</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.navCenterButton}>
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
            <MaterialCommunityIcons
              name="file-upload-outline"
              size={20}
              color={theme.colors.textSoft}
            />
            <Text style={styles.navText}>Arquivo</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <Modal
        visible={modalMetasAberto}
        transparent
        animationType="slide"
        onRequestClose={() => setModalMetasAberto(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalDismissArea}
            activeOpacity={1}
            onPress={() => setModalMetasAberto(false)}
          />

          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />

            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <View style={styles.modalHeaderIcon}>
                  <Feather name="target" size={18} color={theme.colors.accent} />
                </View>

                <Text style={styles.modalTitle}>Selecionar meta</Text>
              </View>

              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setModalMetasAberto(false)}
              >
                <Feather name="x" size={20} color={theme.colors.textSoft} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalDivider} />

            <TouchableOpacity
              style={[
                styles.metaModalItem,
                !metaSelecionada && styles.metaModalItemActive,
              ]}
              onPress={() => {
                setMetaSelecionada(null);
                setModalMetasAberto(false);
              }}
            >
              <View style={styles.metaModalItemLeft}>
                <View style={styles.metaModalIconBox}>
                  <Feather name="x-circle" size={16} color={theme.colors.textSoft} />
                </View>

                <Text style={styles.metaModalItemTitle}>Nenhuma meta</Text>
              </View>

              {!metaSelecionada && (
                <View style={styles.metaModalCheck}>
                  <Feather name="check" size={14} color={theme.colors.accent} />
                </View>
              )}
            </TouchableOpacity>

            {metas.length === 0 ? (
              <View style={styles.metaModalEmpty}>
                <MaterialCommunityIcons
                  name="target"
                  size={40}
                  color="rgba(110,232,106,0.35)"
                />

                <Text style={styles.metaModalEmptyTitle}>
                  Nenhuma meta cadastrada
                </Text>

                <Text style={styles.metaModalEmptyText}>
                  Crie metas na aba "Metas" para associar aos seus consumos.
                </Text>
              </View>
            ) : (
              <FlatList
                data={metas}
                keyExtractor={(item) => String(item.id)}
                style={styles.metaModalList}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                  const ativo = metaSelecionada?.id === item.id;

                  return (
                    <TouchableOpacity
                      style={[
                        styles.metaModalItem,
                        ativo && styles.metaModalItemActive,
                      ]}
                      onPress={() => {
                        setMetaSelecionada(item);
                        setModalMetasAberto(false);
                      }}
                    >
                      <View style={styles.metaModalItemLeft}>
                        <View style={styles.metaModalIconBox}>
                          <Feather
                            name="target"
                            size={16}
                            color={ativo ? theme.colors.accent : theme.colors.textSoft}
                          />
                        </View>

                        <View style={{ flex: 1 }}>
                          <Text style={styles.metaModalItemTitle} numberOfLines={1}>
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

      {Platform.OS !== 'web' && (
        <Modal
          visible={modalCalendarioAberto}
          transparent
          animationType="slide"
          onRequestClose={() => setModalCalendarioAberto(false)}
        >
          <View style={styles.modalOverlay}>
            <TouchableOpacity
              style={styles.modalDismissArea}
              activeOpacity={1}
              onPress={() => setModalCalendarioAberto(false)}
            />

            <View style={[styles.modalSheet, styles.modalSheetCalendario]}>
              <View style={styles.modalHandle} />

              <View style={styles.modalHeader}>
                <View style={styles.modalHeaderLeft}>
                  <View style={styles.modalHeaderIcon}>
                    <Ionicons
                      name="calendar-outline"
                      size={18}
                      color={theme.colors.accent}
                    />
                  </View>

                  <Text style={styles.modalTitle}>Selecionar data</Text>
                </View>

                <TouchableOpacity
                  style={styles.modalCloseButton}
                  onPress={() => setModalCalendarioAberto(false)}
                >
                  <Feather name="x" size={20} color={theme.colors.textSoft} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalDivider} />

              {data ? (
                <View style={styles.dataAtualBox}>
                  <Ionicons
                    name="checkmark-circle"
                    size={18}
                    color={theme.colors.accent}
                  />

                  <Text style={styles.dataAtualText}>
                    Data selecionada:{' '}
                    <Text style={{ color: theme.colors.accent, fontWeight: '800' }}>
                      {data}
                    </Text>
                  </Text>
                </View>
              ) : (
                <View style={styles.dataAtualBox}>
                  <Ionicons
                    name="calendar-outline"
                    size={18}
                    color={theme.colors.textSoft}
                  />

                  <Text style={styles.dataAtualText}>
                    Nenhuma data selecionada
                  </Text>
                </View>
              )}

              <View style={styles.datePickerContainer}>
                <DateTimePicker
                  value={dataSelecionada}
                  mode="date"
                  display="inline"
                  maximumDate={new Date()}
                  themeVariant={modoClaro ? 'light' : 'dark'}
                  accentColor={theme.colors.accent}
                  onChange={(event, selectedDate) => {
                    if (selectedDate) {
                      setDataSelecionada(selectedDate);
                    }
                  }}
                  style={styles.datePicker}
                />
              </View>

              <View style={styles.calModalActions}>
                <TouchableOpacity
                  style={styles.calModalBtnSecundario}
                  onPress={() => {
                    setData('');
                    setModalCalendarioAberto(false);
                  }}
                >
                  <Text style={styles.calModalBtnSecundarioText}>Limpar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.calModalBtnPrimario}
                  onPress={() => {
                    setData(formatarData(dataSelecionada));
                    setModalCalendarioAberto(false);
                  }}
                >
                  <Feather name="check" size={16} color={theme.colors.buttonText} />
                  <Text style={styles.calModalBtnPrimarioText}>Confirmar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      <MenuLateralPerfil
        aberto={menuAberto}
        fechar={() => setMenuAberto(false)}
        usuario={usuario}
        router={router}
        theme={theme}
        modoClaro={modoClaro}
      />
    </SafeAreaView>
  );
}

function MenuLateralPerfil({
  aberto,
  fechar,
  usuario,
  router,
  theme,
  modoClaro,
}: {
  aberto: boolean;
  fechar: () => void;
  usuario: Usuario | null;
  router: ReturnType<typeof useRouter>;
  theme: any;
  modoClaro: boolean;
}) {
  const styles = criarStyles(theme, modoClaro);

  async function sair() {
    await AsyncStorage.clear();
    router.replace('/(auth)/login');
  }

  if (!aberto) return null;

  return (
    <View style={styles.menuOverlay}>
      <TouchableOpacity
        style={styles.menuAreaFechar}
        activeOpacity={1}
        onPress={fechar}
      />

      <View style={styles.menuContainer}>
        <View style={styles.menuHeader}>
          <View style={styles.menuAvatar}>
            {usuario?.fotoPerfil ? (
              <Image source={{ uri: usuario.fotoPerfil }} style={styles.menuAvatarImage} />
            ) : (
              <MaterialCommunityIcons
                name="leaf"
                size={26}
                color={theme.colors.accent}
              />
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

    container: { flex: 1 },

    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 14,
      paddingBottom: 130,
    },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 16,
    },

    headerLeft: { flexDirection: 'row', alignItems: 'center' },

    logoCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: modoClaro ? 'rgba(31,174,75,0.10)' : 'rgba(120,255,140,0.08)',
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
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

    headerTitle: {
      color: theme.colors.accent,
      fontSize: 14,
      marginTop: 2,
    },

    menuButton: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: modoClaro ? '#FFFFFF' : 'rgba(255,255,255,0.05)',
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },

    mainCard: {
      backgroundColor: theme.colors.card,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: 14,
    },

    formHeaderCard: {
      backgroundColor: modoClaro ? '#FFFFFF' : 'rgba(12, 58, 50, 0.92)',
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      paddingVertical: 14,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 14,
    },

    formHeaderIcon: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: modoClaro ? 'rgba(31,174,75,0.10)' : 'rgba(120,255,140,0.08)',
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },

    formHeaderText: {
      color: theme.colors.text,
      fontSize: 18,
      fontWeight: '800',
      lineHeight: 24,
    },

    formHeaderHighlight: {
      color: theme.colors.accent,
    },

    formCard: {
      backgroundColor: modoClaro ? '#FFFFFF' : 'rgba(5, 53, 49, 0.76)',
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: 14,
      marginBottom: 14,
    },

    label: {
      color: theme.colors.text,
      fontSize: 15,
      fontWeight: '800',
      marginBottom: 8,
      marginTop: 2,
    },

    labelOptional: {
      color: theme.colors.textSoft,
      fontSize: 12,
      fontWeight: '600',
    },

    dropdownWrapper: {
      marginBottom: 14,
      position: 'relative',
      zIndex: 12,
    },

    dropdownButton: {
      height: 54,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      backgroundColor: theme.colors.input,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },

    dropdownLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      marginRight: 8,
    },

    dropdownText: {
      color: theme.colors.text,
      fontSize: 15,
      marginLeft: 10,
      fontWeight: '600',
      flex: 1,
    },

    dropdownMenu: {
      position: 'absolute',
      top: 60,
      left: 0,
      right: 0,
      borderRadius: 16,
      backgroundColor: theme.colors.card,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      overflow: 'hidden',
      zIndex: 20,
    },

    dropdownItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      paddingVertical: 13,
      borderBottomWidth: 1,
      borderBottomColor: modoClaro ? 'rgba(16,50,33,0.06)' : 'rgba(255,255,255,0.06)',
    },

    dropdownItemText: {
      color: theme.colors.text,
      fontSize: 15,
      marginLeft: 10,
    },

    dropdownItemDescription: {
      fontSize: 11,
      color: theme.colors.textSoft,
      marginLeft: 0,
      marginTop: 1,
    },

    inputBox: {
      height: 54,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      backgroundColor: theme.colors.input,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 14,
    },

    inputPrefix: {
      color: theme.colors.accent,
      fontSize: 17,
      fontWeight: '900',
      marginRight: 12,
    },

    inputIcon: { marginRight: 10 },

    input: {
      flex: 1,
      color: theme.colors.text,
      fontSize: 15,
    },

    metaSelectButton: {
      height: 54,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      backgroundColor: theme.colors.input,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },

    metaSelectButtonActive: {
      borderColor: theme.colors.accent,
      backgroundColor: modoClaro ? 'rgba(31,174,75,0.06)' : 'rgba(4, 44, 38, 0.96)',
    },

    metaBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: modoClaro ? 'rgba(31,174,75,0.08)' : 'rgba(122,244,108,0.07)',
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginTop: -4,
      marginBottom: 14,
    },

    metaBadgeLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      marginRight: 8,
    },

    metaBadgeIconCircle: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: modoClaro ? 'rgba(31,174,75,0.12)' : 'rgba(122,244,108,0.12)',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 10,
    },

    metaBadgeTitle: {
      color: theme.colors.text,
      fontSize: 13,
      fontWeight: '700',
    },

    metaBadgeSub: {
      color: theme.colors.textSoft,
      fontSize: 11,
      marginTop: 2,
    },

    metaBadgeRemove: { padding: 4 },

    registerButton: {
      height: 60,
      borderRadius: 50,
      backgroundColor: theme.colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 4,
      marginBottom: 4,
    },

    registerButtonLoading: { opacity: 0.85 },

    loadingButtonContent: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
    },

    registerButtonText: {
      color: theme.colors.buttonText,
      fontSize: 20,
      fontWeight: '900',
    },

    successToast: {
      position: 'absolute',
      top: 14,
      left: 16,
      right: 16,
      minHeight: 76,
      borderRadius: 22,
      backgroundColor: theme.colors.accent,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.35)',
      paddingHorizontal: 14,
      paddingVertical: 12,
      flexDirection: 'row',
      alignItems: 'center',
      zIndex: 100,
      elevation: 12,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.25,
      shadowRadius: 10,
    },

    successToastIcon: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: 'rgba(16,50,33,0.12)',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },

    successToastTextWrap: { flex: 1 },

    successToastTitle: {
      color: theme.colors.buttonText,
      fontSize: 15,
      fontWeight: '900',
    },

    successToastSubtitle: {
      color: theme.colors.buttonText,
      fontSize: 12,
      fontWeight: '700',
      marginTop: 2,
      opacity: 0.85,
    },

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

    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.60)',
      justifyContent: 'flex-end',
    },

    modalDismissArea: { flex: 1 },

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

    modalSheetCalendario: {
      maxHeight: '88%',
    },

    modalHandle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: modoClaro ? 'rgba(16,50,33,0.18)' : 'rgba(110,232,106,0.25)',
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
    },

    modalHeaderIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: modoClaro ? 'rgba(31,174,75,0.10)' : 'rgba(122,244,108,0.10)',
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },

    modalTitle: {
      color: theme.colors.text,
      fontSize: 16,
      fontWeight: '800',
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
      backgroundColor: theme.colors.cardBorder,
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
      borderBottomColor: modoClaro ? 'rgba(16,50,33,0.06)' : 'rgba(110,232,106,0.07)',
    },

    metaModalItemActive: {
      backgroundColor: modoClaro ? 'rgba(31,174,75,0.08)' : 'rgba(122,244,108,0.06)',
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
      backgroundColor: modoClaro ? 'rgba(16,50,33,0.06)' : 'rgba(199,214,206,0.08)',
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },

    metaModalItemTitle: {
      color: theme.colors.text,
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
      backgroundColor: modoClaro ? 'rgba(31,174,75,0.10)' : 'rgba(122,244,108,0.14)',
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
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

    dataAtualBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: modoClaro ? 'rgba(16,50,33,0.05)' : 'rgba(18,55,40,0.60)',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      paddingHorizontal: 14,
      paddingVertical: 10,
      marginBottom: 16,
    },

    dataAtualText: {
      color: theme.colors.textSoft,
      fontSize: 13,
      fontWeight: '600',
    },

    datePickerContainer: {
      alignItems: 'center',
      backgroundColor: modoClaro ? '#FFFFFF' : 'rgba(4,39,37,0.60)',
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      overflow: 'hidden',
      marginBottom: 20,
    },

    datePicker: {
      width: '100%',
    },

    calModalActions: {
      flexDirection: 'row',
      gap: 10,
    },

    calModalBtnSecundario: {
      flex: 1,
      height: 50,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      backgroundColor: modoClaro ? 'rgba(16,50,33,0.06)' : 'rgba(18,55,40,0.50)',
      alignItems: 'center',
      justifyContent: 'center',
    },

    calModalBtnSecundarioText: {
      color: theme.colors.textSoft,
      fontSize: 15,
      fontWeight: '700',
    },

    calModalBtnPrimario: {
      flex: 2,
      height: 50,
      borderRadius: 16,
      backgroundColor: theme.colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
    },

    calModalBtnPrimarioText: {
      color: theme.colors.buttonText,
      fontSize: 15,
      fontWeight: '900',
    },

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
      borderRightWidth: 1,
      borderRightColor: theme.colors.cardBorder,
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
      backgroundColor: modoClaro ? 'rgba(31,174,75,0.10)' : 'rgba(120,255,140,0.10)',
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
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
      color: theme.colors.textSoft,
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