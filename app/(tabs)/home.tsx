import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useAppTheme } from "../../contexts/ThemeContext";
import { API_ROUTES, apiFetch } from "../../services/api";

type TipoGrafico = "tipo" | "dia" | "mes" | "todos";

type Usuario = {
  id?: string | number;
  id_usuario?: string | number;
  usuario_id?: string | number;
  user_id?: string | number;
  nome?: string;
  name?: string;
  email?: string;
  fotoPerfil?: string | null;
};

type Consumo = {
  gasto?: number;
  valor?: number;
  valor_consumo?: number;
  valor_gasto?: number;
  valor_conta?: number;
  tipo?: string;
  unidade?: string;
  tipo_consumo?: string;
  categoria?: string;
  tipo_recurso?: string;
  data?: string;
  data_consumo?: string;
  data_registro?: string;
  id_meta?: number;
  id_metas?: number;
  meta_id?: number;
  id_meta_associada?: number;
  metas_id?: number;
  meta?: any;
};

type MetaApi = {
  id_metas?: number;
  id?: number;
  objetivo?: string;
  valor_limit?: number;
  data_meta?: string;
  id_usuario?: number;
};

const CORES_GRAFICO = ["#6EEB62", "#7CE35A", "#FF6B4A", "#C6E34E", "#53D8FF"];

const MODOS_GRAFICO: { key: TipoGrafico; label: string }[] = [
  { key: "tipo", label: "Tipo" },
  { key: "dia", label: "Dia" },
  { key: "mes", label: "Mês" },
  { key: "todos", label: "Todos" },
];

function selecionarMetaImportante(metas: MetaApi[]): MetaApi | null {
  if (!metas || metas.length === 0) return null;

  const metasOrdenadas = [...metas].sort((a, b) => {
    const valorA = Number(a.valor_limit ?? 0);
    const valorB = Number(b.valor_limit ?? 0);

    if (valorA !== valorB) return valorA - valorB;

    const dataA = new Date(a.data_meta || "").getTime() || 0;
    const dataB = new Date(b.data_meta || "").getTime() || 0;
    return dataA - dataB;
  });

  return metasOrdenadas[0];
}

function pegarIdMetaAssociadaConsumo(item: any) {
  return (
    Number(
      item.id_meta ??
        item.meta_id ??
        item.id_metas ??
        item.metas_id ??
        item.id_meta_associada ??
        item.meta?.id_metas ??
        item.meta?.id ??
        0,
    ) || 0
  );
}

function calcularTotalConsumidoDaMeta(consumos: any[], idMeta: number): number {
  if (!idMeta) return 0;

  return consumos.reduce((acc, item) => {
    const idMetaDoConsumo = pegarIdMetaAssociadaConsumo(item);

    if (Number(idMetaDoConsumo) !== Number(idMeta)) {
      return acc;
    }

    return acc + pegarValorConsumo(item);
  }, 0);
}

function formatarData(dataIso?: string): string {
  if (!dataIso) return "—";
  const partes = dataIso.split("T")[0].split("-");
  if (partes.length !== 3) return dataIso;
  const [ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
}

async function pegarMetasConcluidasLocais() {
  const salvo = await AsyncStorage.getItem("metas_concluidas");
  return salvo ? JSON.parse(salvo) : [];
}

async function salvarMetaConcluidaLocal(id: number) {
  const metasConcluidas = await pegarMetasConcluidasLocais();
  const listaNumerica = metasConcluidas.map(Number);

  if (!listaNumerica.includes(Number(id))) {
    listaNumerica.push(Number(id));
    await AsyncStorage.setItem(
      "metas_concluidas",
      JSON.stringify(listaNumerica),
    );
  }
}

function pegarIdMeta(meta: any) {
  if (!meta) return 0;

  return (
    Number(
      meta.id_metas ??
        meta.id ??
        meta.meta_id ??
        meta.id_meta ??
        meta.metas_id ??
        0,
    ) || 0
  );
}


function normalizarTipoConsumo(item: any): string {
  const bruto = String(
    item?.unidade ??
      item?.tipo ??
      item?.tipo_consumo ??
      item?.categoria ??
      item?.tipo_recurso ??
      "Consumo",
  )
    .trim()
    .toLowerCase();

  const mapa: Record<string, string> = {
    l: "Água",
    litro: "Água",
    litros: "Água",
    água: "Água",
    agua: "Água",
    m3: "Água",
    "m³": "Água",
    kwh: "Energia",
    energia: "Energia",
    luz: "Energia",
    m3g: "Gás",
    gas: "Gás",
    gás: "Gás",
    combustivel: "Combustível",
    combustível: "Combustível",
    gasolina: "Combustível",
    etanol: "Combustível",
    diesel: "Combustível",
    alcool: "Combustível",
    álcool: "Combustível",
  };

  if (mapa[bruto]) return mapa[bruto];

  if (bruto === "desconhecido" || bruto === "undefined" || bruto === "null") {
    return "Consumo";
  }

  return bruto.charAt(0).toUpperCase() + bruto.slice(1);
}

function pegarValorConsumo(item: any) {
  return (
    Number(
      item.gasto ??
        item.valor ??
        item.valor_consumo ??
        item.valor_gasto ??
        item.valor_conta ??
        0,
    ) || 0
  );
}

export default function Home() {
  const router = useRouter();
  const { theme, modoClaro } = useAppTheme();
  const styles = criarStyles(theme, modoClaro);

  const metasAvisadasRef = useRef<number[]>([]);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [consumos, setConsumos] = useState<Consumo[]>([]);
  const [tipoGrafico, setTipoGrafico] = useState<TipoGrafico>("tipo");
  const [menuAberto, setMenuAberto] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [metas, setMetas] = useState<MetaApi[]>([]);

  const carregarHome = useCallback(async () => {
    try {
      setCarregando(true);

      const [usuarioSalvo, usuarioId] = await Promise.all([
        AsyncStorage.getItem("usuario"),
        AsyncStorage.getItem("usuario_id"),
      ]);

      if (!usuarioSalvo || !usuarioId) {
        router.replace("/(auth)/login");
        return;
      }

      try {
        const usuarioLocal: Usuario = JSON.parse(usuarioSalvo);

        setUsuario({
          id:
            usuarioLocal.id ||
            usuarioLocal.id_usuario ||
            usuarioLocal.usuario_id ||
            usuarioLocal.user_id,
          nome: usuarioLocal.nome || usuarioLocal.name || "Usuário",
          email: usuarioLocal.email || "usuario@email.com",
          fotoPerfil: usuarioLocal.fotoPerfil || null,
        });
      } catch {
        setUsuario(null);
      }

      const [dadosConsumo, dadosMetas] = await Promise.all([
        apiFetch(`${API_ROUTES.CONSUMO.LISTAR}?id_usuario=${usuarioId}`),
        apiFetch(`${API_ROUTES.METAS.LISTAR}?id_usuario=${usuarioId}`),
      ]);

      setConsumos(Array.isArray(dadosConsumo) ? dadosConsumo : []);

      const metasConcluidas = await pegarMetasConcluidasLocais();
      const metasConcluidasNumericas = metasConcluidas.map(Number);

      const metasFiltradas = Array.isArray(dadosMetas)
        ? dadosMetas
            .filter((meta: any) => {
              const idMeta = pegarIdMeta(meta);
              return !metasConcluidasNumericas.includes(idMeta);
            })
            .sort(
              (a: any, b: any) =>
                Number(a.valor_limit ?? 0) - Number(b.valor_limit ?? 0),
            )
        : [];

      setMetas(metasFiltradas);
    } catch (error) {
      console.log("ERRO AO CARREGAR HOME:", error);
      setConsumos([]);
      setMetas([]);
    } finally {
      setCarregando(false);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      carregarHome();
    }, [carregarHome]),
  );

  const chartData = useMemo(() => {
    if (consumos.length === 0) {
      return [{ label: "Água", value: 0, color: CORES_GRAFICO[0] }];
    }

    const resumo = consumos.reduce<Record<string, number>>(
      (acc, item, index) => {
        const valor = pegarValorConsumo(item);

        let chave = normalizarTipoConsumo(item);

        const dataRaw = item.data ?? item.data_consumo ?? item.data_registro;
        const dataItem = dataRaw ? new Date(dataRaw) : null;
        const dataValida = dataItem && !Number.isNaN(dataItem.getTime());

        if (tipoGrafico === "dia") {
          chave = dataValida
            ? `Dia ${String(dataItem.getDate()).padStart(2, "0")}`
            : "Sem data";
        }

        if (tipoGrafico === "mes") {
          chave = dataValida
            ? `${String(dataItem.getMonth() + 1).padStart(2, "0")}/${dataItem.getFullYear()}`
            : "Sem data";
        }

        if (tipoGrafico === "todos") {
          chave = `${chave} ${index + 1}`;
        }

        acc[chave] = (acc[chave] || 0) + valor;
        return acc;
      },
      {},
    );

    return Object.keys(resumo)
      .sort((a, b) => resumo[b] - resumo[a])
      .slice(0, 7)
      .map((chave, index) => ({
        label: chave,
        value: resumo[chave],
        color: CORES_GRAFICO[index % CORES_GRAFICO.length],
      }));
  }, [consumos, tipoGrafico]);

  const maxValue = Math.max(
    ...chartData.map((item) => Number(item.value || 0)),
    1,
  );

  const metaImportante = useMemo(
    () => selecionarMetaImportante(metas),
    [metas],
  );

  const idMetaImportante = useMemo(
    () => (metaImportante ? pegarIdMeta(metaImportante) : 0),
    [metaImportante],
  );

  const totalConsumidoMetaImportante = useMemo(
    () => calcularTotalConsumidoDaMeta(consumos, idMetaImportante),
    [consumos, idMetaImportante],
  );

  React.useEffect(() => {
    async function verificarMetaConcluida() {
      if (carregando) return;
      if (!metaImportante) return;

      const idMeta = pegarIdMeta(metaImportante);
      const valorLimite = Number(metaImportante.valor_limit ?? 0);
      const objetivo = metaImportante.objetivo || "sua meta";

      if (!idMeta || valorLimite <= 0) return;

      if (totalConsumidoMetaImportante >= valorLimite) {
        if (metasAvisadasRef.current.includes(idMeta)) return;

        metasAvisadasRef.current.push(idMeta);

        await salvarMetaConcluidaLocal(idMeta);

        setMetas((anteriores) =>
          anteriores
            .filter((meta) => pegarIdMeta(meta) !== idMeta)
            .sort(
              (a, b) => Number(a.valor_limit ?? 0) - Number(b.valor_limit ?? 0),
            ),
        );

        setTimeout(() => {
          Alert.alert(
            "Meta concluída com sucesso! 🌱🎉",
            `Parabéns! A meta "${objetivo}" foi vencida. Você deu mais um passo verde no Eco Control!`,
          );
        }, 300);
      }
    }

    verificarMetaConcluida();
  }, [carregando, metaImportante, totalConsumidoMetaImportante]);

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
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Header
            carregando={carregando}
            nome={usuario?.nome}
            abrirMenu={() => setMenuAberto(true)}
            styles={styles}
            theme={theme}
          />

          <CardsResumo
            metaImportante={metaImportante}
            totalConsumido={totalConsumidoMetaImportante}
            carregando={carregando}
            styles={styles}
            theme={theme}
          />

          <Text style={styles.sectionTitle}>Resumo do seu consumo</Text>

          <BotoesGrafico
            tipoGrafico={tipoGrafico}
            setTipoGrafico={setTipoGrafico}
            styles={styles}
          />

          <Grafico
            chartData={chartData}
            maxValue={maxValue}
            styles={styles}
            theme={theme}
            modoClaro={modoClaro}
          />
        </ScrollView>

        <BottomNav router={router} styles={styles} theme={theme} />

        <MenuLateralHome
          aberto={menuAberto}
          fechar={() => setMenuAberto(false)}
          usuario={usuario}
          router={router}
          styles={styles}
          theme={theme}
          modoClaro={modoClaro}
        />
      </LinearGradient>
    </SafeAreaView>
  );
}

function Header({
  carregando,
  nome,
  abrirMenu,
  styles,
  theme,
}: {
  carregando: boolean;
  nome?: string;
  abrirMenu: () => void;
  styles: any;
  theme: any;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        <View style={styles.logoCircle}>
          <MaterialCommunityIcons
            name="leaf"
            size={24}
            color={theme.colors.accent}
          />
        </View>

        <View>
          <Text style={styles.title}>
            {carregando
              ? "Carregando..."
              : nome
                ? `Bem-vindo, ${nome}!`
                : "Bem-vindo!"}
          </Text>
          <Text style={styles.brand}>ECO CONTROL</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.circleButton} onPress={abrirMenu}>
        <Feather name="menu" size={24} color={theme.colors.text} />
      </TouchableOpacity>
    </View>
  );
}

function CardsResumo({
  metaImportante,
  totalConsumido,
  carregando,
  styles,
  theme,
}: {
  metaImportante: MetaApi | null;
  totalConsumido: number;
  carregando: boolean;
  styles: any;
  theme: any;
}) {
  const valorLimit = metaImportante?.valor_limit ?? 0;
  const gastoAtual = Math.min(totalConsumido, valorLimit);
  const porcentagem =
    valorLimit > 0 ? Math.round((gastoAtual / valorLimit) * 100) : 0;

  const gastoFormatado = gastoAtual.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const limitFormatado =
    valorLimit > 0
      ? valorLimit.toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL",
        })
      : "R$0,00";

  const dataLimite = formatarData(metaImportante?.data_meta);
  const objetivo = metaImportante?.objetivo ?? null;

  return (
    <View style={styles.topCardsRow}>
      <View style={styles.metaCard}>
        <View style={styles.metaHeader}>
          <Feather name="target" size={18} color={theme.colors.accent} />
          <Text style={styles.metaTitle}>Meta importante</Text>
        </View>

        {carregando ? (
          <Text style={styles.metaSubtitle}>Carregando...</Text>
        ) : !metaImportante ? (
          <>
            <Text style={styles.metaSubtitle}>Nenhuma meta</Text>
            <Text style={[styles.metaDate, { marginTop: 8 }]}>
              Cadastre uma meta na aba Metas
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.metaSubtitle} numberOfLines={2}>
              {objetivo}
            </Text>

            <Text style={styles.metaMoney}>
              <Text style={styles.metaMoneyStrong}>{gastoFormatado}</Text>
              <Text style={styles.metaMoneySoft}> / {limitFormatado}</Text>
            </Text>

            <View style={styles.progressTrack}>
              <View
                style={[styles.progressFill, { width: `${porcentagem}%` }]}
              />
            </View>

            <Text style={styles.metaProgressText}>
              {porcentagem}% da meta atingida
            </Text>

            <View style={styles.metaDateRow}>
              <Feather
                name="calendar"
                size={15}
                color={theme.colors.textSoft}
              />
              <Text style={styles.metaDate}>Data limite: {dataLimite}</Text>
            </View>
          </>
        )}
      </View>

      <View style={styles.visualCard}>
        <MaterialCommunityIcons
          name="sprout"
          size={54}
          color={theme.colors.accent}
        />
        <Text style={styles.visualText}>
          Pequenas atitudes geram grandes{"\n"}
          <Text style={styles.visualTextHighlight}>transformações.</Text>
        </Text>
      </View>
    </View>
  );
}

function MenuLateralHome({
  aberto,
  fechar,
  usuario,
  router,
  styles,
  theme,
  modoClaro,
}: {
  aberto: boolean;
  fechar: () => void;
  usuario: Usuario | null;
  router: ReturnType<typeof useRouter>;
  styles: any;
  theme: any;
  modoClaro: boolean;
}) {
  async function sair() {
    await AsyncStorage.clear();
    router.replace("/(auth)/login");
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
              <Image
                source={{ uri: usuario.fotoPerfil }}
                style={styles.menuAvatarImage}
              />
            ) : (
              <MaterialCommunityIcons
                name="leaf"
                size={26}
                color={theme.colors.accent}
              />
            )}
          </View>

          <View style={styles.menuUserInfo}>
            <Text style={styles.menuNome}>{usuario?.nome || "Usuário"}</Text>
          </View>

          <TouchableOpacity onPress={fechar} style={styles.menuCloseButton}>
            <Feather name="x" size={22} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => {
            fechar();
            router.push("/configuracoes");
          }}
        >
          <Feather name="settings" size={20} color={theme.colors.textSoft} />
          <Text style={styles.menuItemText}>Configurações</Text>
        </TouchableOpacity>

        <View style={styles.menuSpacer} />

        <TouchableOpacity style={styles.menuSair} onPress={sair}>
          <Feather
            name="log-out"
            size={18}
            color={modoClaro ? "#E5484D" : "#FF6B4A"}
          />
          <Text style={styles.menuSairText}>Sair</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function BotoesGrafico({
  tipoGrafico,
  setTipoGrafico,
  styles,
}: {
  tipoGrafico: TipoGrafico;
  setTipoGrafico: (tipo: TipoGrafico) => void;
  styles: any;
}) {
  return (
    <View style={styles.filtroContainer}>
      {MODOS_GRAFICO.map((item) => {
        const ativo = tipoGrafico === item.key;

        return (
          <TouchableOpacity
            key={item.key}
            onPress={() => setTipoGrafico(item.key)}
            style={[styles.filtroBotao, ativo && styles.filtroBotaoAtivo]}
          >
            <Text
              style={[styles.filtroTexto, ativo && styles.filtroTextoAtivo]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function Grafico({
  chartData,
  maxValue,
  styles,
  theme,
  modoClaro,
}: {
  chartData: { label: string; value: number; color: string }[];
  maxValue: number;
  styles: any;
  theme: any;
  modoClaro: boolean;
}) {
  const semDados =
    chartData.length === 1 &&
    chartData[0].value === 0 &&
    chartData[0].label === "Água";

  return (
    <View style={styles.chartCard}>
      <View style={styles.chartArea}>
        {semDados ? (
          <View style={styles.semDadosContainer}>
            <MaterialCommunityIcons
              name="leaf-off"
              size={40}
              color={theme.colors.textSoft}
            />

            <Text style={styles.semDadosTitulo}>Nenhum consumo registrado</Text>

            <Text style={styles.semDadosSub}>
              Comece adicionando seu primeiro consumo para visualizar os dados
              aqui.
            </Text>
          </View>
        ) : (
          chartData.map((item) => {
            const barHeight = maxValue > 0 ? (item.value / maxValue) * 95 : 0;

            return (
              <View key={item.label} style={styles.barColumn}>
                <Text style={styles.barValue}>
                  {item.value.toLocaleString("pt-BR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </Text>

                <View
                  style={[
                    styles.bar,
                    {
                      height: barHeight,
                      backgroundColor: item.color,
                    },
                  ]}
                />

                <Text style={styles.barLabel}>{item.label}</Text>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

function BottomNav({
  router,
  styles,
  theme,
}: {
  router: ReturnType<typeof useRouter>;
  styles: any;
  theme: any;
}) {
  return (
    <View style={styles.bottomNav}>
      <TouchableOpacity style={styles.navItemActive}>
        <Ionicons name="home" size={20} color={theme.colors.accent} />
        <Text style={styles.navTextActive}>Início</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navItem}
        onPress={() => router.push("/consumo/analise-consumos")}
      >
        <Ionicons
          name="bar-chart-outline"
          size={20}
          color={theme.colors.textSoft}
        />
        <Text style={styles.navText}>Consumo</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navCenterButton}
        onPress={() => router.push("/consumo/registro-consumo")}
      >
        <Feather name="plus" size={26} color={theme.colors.buttonText} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navItem}
        onPress={() => router.push("/metas")}
      >
        <Feather name="target" size={20} color={theme.colors.textSoft} />
        <Text style={styles.navText}>Metas</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navItem}
        onPress={() => router.push("/documento")}
      >
        <MaterialCommunityIcons
          name="file-upload-outline"
          size={20}
          color={theme.colors.textSoft}
        />
        <Text style={styles.navText}>Arquivo</Text>
      </TouchableOpacity>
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
      paddingHorizontal: 18,
      paddingTop: 18,
      paddingBottom: 150,
    },

    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 20,
    },
    headerLeft: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
    },
    logoCircle: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: modoClaro
        ? "rgba(31,174,75,0.10)"
        : "rgba(120,255,140,0.08)",
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    title: {
      fontSize: 20,
      fontWeight: "bold",
      color: theme.colors.text,
    },
    brand: {
      color: theme.colors.accent,
      fontSize: 15,
      fontWeight: "800",
      marginTop: 2,
    },
    circleButton: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: modoClaro ? "#FFFFFF" : "rgba(255,255,255,0.05)",
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      alignItems: "center",
      justifyContent: "center",
    },

    menuOverlay: {
      ...StyleSheet.absoluteFillObject,
      flexDirection: "row",
      zIndex: 50,
    },
    menuAreaFechar: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.35)",
    },
    menuContainer: {
      width: "68%",
      height: "100%",
      backgroundColor: theme.colors.card,
      paddingTop: 36,
      paddingHorizontal: 18,
      paddingBottom: 28,
      borderRightWidth: 1,
      borderRightColor: theme.colors.cardBorder,
    },
    menuHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 28,
    },
    menuAvatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: modoClaro
        ? "rgba(31,174,75,0.10)"
        : "rgba(120,255,140,0.10)",
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
      overflow: "hidden",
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
      fontWeight: "900",
    },
    menuEmail: {
      color: theme.colors.textSoft,
      fontSize: 11,
      fontWeight: "600",
      marginTop: 2,
    },
    menuCloseButton: {
      padding: 4,
    },
    menuItem: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 14,
    },
    menuItemText: {
      color: theme.colors.textSoft,
      fontSize: 15,
      fontWeight: "700",
      marginLeft: 12,
    },
    menuSpacer: {
      flex: 1,
    },
    menuSair: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 14,
    },
    menuSairText: {
      color: "#FF6B4A",
      fontSize: 15,
      fontWeight: "800",
      marginLeft: 10,
    },

    topCardsRow: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 24,
    },
    metaCard: {
      flex: 1.2,
      backgroundColor: modoClaro ? "#FFFFFF" : theme.colors.card,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: 16,
    },
    metaHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 16,
    },
    metaTitle: {
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: "800",
      marginLeft: 8,
    },
    metaSubtitle: {
      color: theme.colors.textSoft,
      fontSize: 16,
      marginBottom: 14,
    },
    metaMoney: {
      marginBottom: 18,
    },
    metaMoneyStrong: {
      color: theme.colors.accent,
      fontSize: 20,
      fontWeight: "900",
    },
    metaMoneySoft: {
      color: theme.colors.textSoft,
      fontSize: 18,
      fontWeight: "700",
    },
    progressTrack: {
      height: 18,
      borderRadius: 999,
      backgroundColor: modoClaro
        ? "rgba(16,50,33,0.10)"
        : "rgba(255,255,255,0.10)",
      overflow: "hidden",
      marginBottom: 16,
      justifyContent: "center",
    },
    progressFill: {
      height: "100%",
      backgroundColor: theme.colors.accent,
      borderRadius: 999,
    },
    metaProgressText: {
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: "800",
      marginBottom: 14,
    },
    metaDateRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    metaDate: {
      color: theme.colors.textSoft,
      fontSize: 12,
      marginLeft: 8,
    },
    visualCard: {
      flex: 0.82,
      backgroundColor: modoClaro ? "#FFFFFF" : theme.colors.card,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: 18,
      alignItems: "center",
      justifyContent: "space-around",
    },
    visualText: {
      color: theme.colors.text,
      fontSize: 13,
      fontWeight: "700",
      textAlign: "center",
    },
    visualTextHighlight: {
      color: theme.colors.accent,
      fontWeight: "900",
    },

    sectionTitle: {
      color: theme.colors.text,
      fontSize: 16,
      fontWeight: "900",
      marginBottom: 14,
    },
    filtroContainer: {
      flexDirection: "row",
      backgroundColor: modoClaro
        ? "rgba(16,50,33,0.06)"
        : "rgba(255,255,255,0.04)",
      borderRadius: 14,
      padding: 6,
      marginBottom: 16,
      justifyContent: "space-between",
    },
    filtroBotao: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 10,
      alignItems: "center",
    },
    filtroBotaoAtivo: {
      backgroundColor: modoClaro
  ? '#34C759'
  : theme.colors.accent,
    },
    filtroTexto: {
      color: theme.colors.textSoft,
      fontSize: 13,
      fontWeight: "700",
    },
    filtroTextoAtivo: {
      color: theme.colors.buttonText,
      fontWeight: "900",
    },

    chartCard: {
      backgroundColor: modoClaro ? "#FFFFFF" : theme.colors.card,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: 16,
      marginBottom: 24,
    },
    chartArea: {
      height: 150,
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-around",
    },
    semDadosContainer: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 20,
    },
    semDadosTitulo: {
      color: theme.colors.text,
      fontSize: 16,
      fontWeight: "bold",
      marginTop: 10,
    },
    semDadosSub: {
      color: theme.colors.textSoft,
      fontSize: 13,
      textAlign: "center",
      marginTop: 6,
    },
    barColumn: {
      alignItems: "center",
      justifyContent: "flex-end",
    },
    barValue: {
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: "800",
      marginBottom: 8,
    },
    bar: {
      width: 36,
      borderTopLeftRadius: 8,
      borderTopRightRadius: 8,
    },
    barLabel: {
      color: theme.colors.textSoft,
      fontSize: 11,
      marginTop: 10,
    },

    bottomNav: {
      position: "absolute",
      left: 18,
      right: 18,
      bottom: 14,
      height: 68,
      borderRadius: 24,
      backgroundColor: modoClaro ? "#FFFFFF" : theme.colors.card,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-around",
    },
    navItem: {
      width: 56,
      alignItems: "center",
      justifyContent: "center",
    },
    navItemActive: {
      width: 56,
      alignItems: "center",
      justifyContent: "center",
    },
    navCenterButton: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: theme.colors.accent,
      alignItems: "center",
      justifyContent: "center",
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
      fontWeight: "800",
      marginTop: 2,
    },
  });
}
