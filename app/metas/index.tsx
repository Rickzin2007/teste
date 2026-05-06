import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useAppTheme } from "../../contexts/ThemeContext";
import { API_ROUTES, apiFetch } from "../../services/api";

type MetaItem = {
  id: number;
  objetivo: string;
  valorLimite: string;
  valorLimiteNumero: number;
  dataFinal: string;
  totalConsumido: number;
  porcentagem: number;
};

type ConsumoItem = {
  gasto?: number;
  valor?: number;
  valor_consumo?: number;
  valor_gasto?: number;
  valor_conta?: number;
  id_meta?: number;
  id_metas?: number;
  meta_id?: number;
  id_meta_associada?: number;
  metas_id?: number;
  meta?: any;
};

type Usuario = {
  nome?: string;
  email?: string;
  fotoPerfil?: string | null;
};

async function pegarMetasConcluidasLocais() {
  const salvo = await AsyncStorage.getItem("metas_concluidas");
  return salvo ? JSON.parse(salvo) : [];
}

function pegarIdMeta(meta: any) {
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

function pegarValorConsumo(consumo: any) {
  return (
    Number(
      consumo.gasto ??
        consumo.valor ??
        consumo.valor_consumo ??
        consumo.valor_gasto ??
        consumo.valor_conta ??
        0,
    ) || 0
  );
}

function pegarIdMetaDoConsumo(consumo: any) {
  return (
    Number(
      consumo.id_meta ??
        consumo.meta_id ??
        consumo.id_metas ??
        consumo.metas_id ??
        consumo.id_meta_associada ??
        consumo.meta?.id_metas ??
        consumo.meta?.id ??
        0,
    ) || 0
  );
}

function calcularTotalConsumidoDaMeta(consumos: ConsumoItem[], idMeta: number) {
  if (!idMeta) return 0;

  return consumos.reduce((total, consumo) => {
    const idMetaDoConsumo = pegarIdMetaDoConsumo(consumo);

    if (Number(idMetaDoConsumo) !== Number(idMeta)) {
      return total;
    }

    return total + pegarValorConsumo(consumo);
  }, 0);
}

export default function MetasScreen() {
  const router = useRouter();
  const { theme, modoClaro } = useAppTheme();
  const styles = criarStyles(theme, modoClaro);

  const [menuAberto, setMenuAberto] = useState(false);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [objetivo, setObjetivo] = useState("");
  const [valorLimite, setValorLimite] = useState("");
  const [dataFinal, setDataFinal] = useState("");
  const [metaExpandida, setMetaExpandida] = useState<number | null>(null);
  const [metas, setMetas] = useState<MetaItem[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState(false);

  async function carregarUsuario() {
    try {
      const usuarioSalvo = await AsyncStorage.getItem("usuario");

      if (usuarioSalvo) {
        const usuarioLocal = JSON.parse(usuarioSalvo);

        setUsuario({
          nome: usuarioLocal.nome || usuarioLocal.name || "Usuário",
          email: usuarioLocal.email || "usuario@email.com",
          fotoPerfil: usuarioLocal.fotoPerfil || null,
        });
      }
    } catch (error) {
      console.log("ERRO AO CARREGAR USUÁRIO NO MENU:", error);
    }
  }

  function formatarValorApi(valor: any) {
    const numero = Number(valor || 0);
    return numero.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function formatarDataApi(data: string) {
    if (!data) return "";

    const partes = data.split("T")[0].split("-");
    if (partes.length !== 3) return data;

    const [ano, mes, dia] = partes;
    return `${dia}/${mes}/${ano}`;
  }

  function formatarMoeda(texto: string) {
    const numeros = texto.replace(/\D/g, "");
    if (!numeros) return "";

    const valor = Number(numeros) / 100;

    return valor.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function limparMoedaParaNumero(valor: string) {
    return Number(valor.replace(/\./g, "").replace(",", "."));
  }

  function formatarDataDigitada(texto: string) {
    const numeros = texto.replace(/\D/g, "").slice(0, 8);

    if (numeros.length <= 2) return numeros;
    if (numeros.length <= 4)
      return `${numeros.slice(0, 2)}/${numeros.slice(2)}`;

    return `${numeros.slice(0, 2)}/${numeros.slice(2, 4)}/${numeros.slice(4)}`;
  }

  function converterDataParaApi(data: string) {
    const partes = data.split("/");
    if (partes.length !== 3) return data;

    const [dia, mes, ano] = partes;
    return `${ano}-${mes}-${dia}`;
  }

  const carregarMetas = useCallback(async () => {
    try {
      const usuarioId =
        (await AsyncStorage.getItem("usuario_id")) ||
        (await AsyncStorage.getItem("id_usuario")) ||
        (await AsyncStorage.getItem("user_id"));

      if (!usuarioId) return;

      const [dadosMetas, dadosConsumos] = await Promise.all([
        apiFetch(`${API_ROUTES.METAS.LISTAR}?id_usuario=${usuarioId}`),
        apiFetch(`${API_ROUTES.CONSUMO.LISTAR}?id_usuario=${usuarioId}`),
      ]);

      const consumos: ConsumoItem[] = Array.isArray(dadosConsumos)
        ? dadosConsumos
        : [];

      const metasConcluidas = await pegarMetasConcluidasLocais();
      const metasConcluidasNumericas = metasConcluidas.map(Number);

      const lista = (dadosMetas || [])
        .filter((item: any) => {
          const idMeta = pegarIdMeta(item);
          return idMeta && !metasConcluidasNumericas.includes(Number(idMeta));
        })
        .map((item: any) => {
          const idMeta = pegarIdMeta(item);

          const valorLimiteNumero = Number(item.valor_limit || 0);
          const totalConsumido = calcularTotalConsumidoDaMeta(consumos, idMeta);
          const totalLimitado = Math.min(totalConsumido, valorLimiteNumero);
          const porcentagem =
            valorLimiteNumero > 0
              ? Math.min(
                  100,
                  Math.round((totalLimitado / valorLimiteNumero) * 100),
                )
              : 0;

          return {
            id: idMeta,
            objetivo: item.objetivo || "Sem objetivo",
            valorLimite: formatarValorApi(item.valor_limit),
            valorLimiteNumero,
            dataFinal: formatarDataApi(item.data_meta),
            totalConsumido: totalLimitado,
            porcentagem,
          };
        })
        .sort(
          (a: MetaItem, b: MetaItem) =>
            a.valorLimiteNumero - b.valorLimiteNumero,
        );

      setMetas(lista);
    } catch (error) {
      console.log("ERRO AO CARREGAR METAS:", error);
    }
  }, []);

  useEffect(() => {
    carregarUsuario();
    carregarMetas();
  }, [carregarMetas]);

  useFocusEffect(
    useCallback(() => {
      carregarMetas();
    }, [carregarMetas]),
  );

  async function criarMeta() {
    if (carregando) return;

    if (!objetivo || !valorLimite || !dataFinal) {
      Alert.alert("Atenção", "Preencha objetivo, valor limite e data final.");
      return;
    }

    try {
      setCarregando(true);

      const usuarioId =
        (await AsyncStorage.getItem("usuario_id")) ||
        (await AsyncStorage.getItem("id_usuario")) ||
        (await AsyncStorage.getItem("user_id"));

      if (!usuarioId) {
        Alert.alert("Erro", "Usuário não encontrado. Faça login novamente.");
        return;
      }

      const corpo = {
        objetivo: objetivo.trim(),
        valor_limit: Number(limparMoedaParaNumero(valorLimite)),
        id_usuario: Number(usuarioId),
        data_meta: converterDataParaApi(dataFinal),
      };

      await apiFetch(API_ROUTES.METAS.CRIAR, {
        method: "POST",
        body: JSON.stringify(corpo),
      });

      setObjetivo("");
      setValorLimite("");
      setDataFinal("");

      await carregarMetas();

      setMensagemSucesso(true);

      setTimeout(() => {
        setMensagemSucesso(false);
      }, 1800);
    } catch (error: any) {
      console.log("ERRO AO CRIAR META:", error);

      Alert.alert(
        "Erro ao criar meta",
        JSON.stringify(error?.data?.detail || error?.data || error),
      );
    } finally {
      setCarregando(false);
    }
  }

  async function excluirMeta(id: number) {
    if (!id) {
      Alert.alert("Erro", "ID da meta não encontrado.");
      return;
    }

    try {
      await apiFetch(API_ROUTES.METAS.DELETAR(id), {
        method: "DELETE",
      });

      setMetas((anterior) => anterior.filter((item) => item.id !== id));

      if (metaExpandida === id) {
        setMetaExpandida(null);
      }

      Alert.alert("Sucesso", "Meta excluída com sucesso!");
    } catch (error: any) {
      console.log("ERRO AO EXCLUIR META:", error);

      Alert.alert(
        "Erro ao excluir meta",
        JSON.stringify(error?.data?.detail || error?.data || error),
      );
    }
  }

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
              <Feather name="check" size={22} color={theme.colors.buttonText} />
            </View>

            <View style={styles.successToastTextWrap}>
              <Text style={styles.successToastTitle}>
                Meta criada com sucesso!
              </Text>
              <Text style={styles.successToastSubtitle}>
                Sua meta foi salva no Eco Control.
              </Text>
            </View>

            <MaterialCommunityIcons
              name="target-account"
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
                  name="target-account"
                  size={22}
                  color="#8CFF8A"
                />
              </View>

              <View>
                <Text style={styles.headerBrand}>ECO CONTROL</Text>
                <Text style={styles.headerTitle}>Nova Meta</Text>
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
            <Text style={styles.formTitle}>Nova Meta 🎯</Text>

            <View style={styles.formBox}>
              <Text style={styles.fieldLabel}>Objetivo:</Text>
              <TextInput
                value={objetivo}
                onChangeText={setObjetivo}
                placeholder="Digite o objetivo"
                placeholderTextColor={theme.colors.placeholder}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Valor Limite:</Text>
              <TextInput
                value={valorLimite}
                onChangeText={(texto) => setValorLimite(formatarMoeda(texto))}
                placeholder="0,00"
                placeholderTextColor={theme.colors.placeholder}
                keyboardType="numeric"
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Data Final:</Text>
              <TextInput
                value={dataFinal}
                onChangeText={(texto) =>
                  setDataFinal(formatarDataDigitada(texto))
                }
                placeholder="DD/MM/AAAA"
                placeholderTextColor={theme.colors.placeholder}
                keyboardType="number-pad"
                maxLength={10}
                style={styles.input}
              />

              <TouchableOpacity
                style={[
                  styles.createButton,
                  carregando && styles.createButtonLoading,
                ]}
                onPress={criarMeta}
                disabled={carregando}
                activeOpacity={0.85}
              >
                {carregando ? (
                  <View style={styles.loadingButtonContent}>
                    <ActivityIndicator size="small" color={theme.colors.buttonText} />
                    <Text style={styles.createButtonText}>Criando...</Text>
                  </View>
                ) : (
                  <Text style={styles.createButtonText}>Criar Meta</Text>
                )}
              </TouchableOpacity>
            </View>

            <Text style={styles.listTitle}>Listagem de metas 🎯</Text>

            <View style={styles.listBox}>
              {metas.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyTitle}>Nenhuma meta cadastrada</Text>
                  <Text style={styles.emptyText}>
                    Assim que você criar uma meta, ela aparecerá aqui.
                  </Text>
                </View>
              ) : (
                metas.map((item) => (
                  <View key={item.id} style={styles.metaCard}>
                    <Text style={styles.infoValue}>
                      Objetivo: {item.objetivo}
                    </Text>
                    <Text style={styles.infoValue}>
                      Valor Limite: {item.valorLimite}
                    </Text>
                    <Text style={styles.infoValue}>
                      Data Limite: {item.dataFinal}
                    </Text>

                    <View style={styles.progressHeader}>
                      <Text style={styles.progressTitle}>
                        Progresso da meta
                      </Text>
                      <Text style={styles.progressPercent}>
                        {item.porcentagem}%
                      </Text>
                    </View>

                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${item.porcentagem}%` },
                        ]}
                      />
                    </View>

                    <Text style={styles.progressMoney}>
                      {item.totalConsumido.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}{" "}
                      de {item.valorLimite}
                    </Text>

                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => excluirMeta(item.id)}
                    >
                      <Text style={styles.deleteButtonText}>Excluir Meta</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomNav}>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.replace("/(tabs)/home")}
          >
            <Ionicons name="home-outline" size={20} color={theme.colors.textSoft} />
            <Text style={styles.navText}>Início</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push("/consumo/analise-consumos")}
          >
            <Ionicons name="bar-chart-outline" size={20} color={theme.colors.textSoft} />
            <Text style={styles.navText}>Consumo</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navCenterButton}
            onPress={() => router.push("/consumo/registro-consumo")}
          >
            <Feather name="plus" size={26} color={theme.colors.buttonText} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItemActive}>
            <Feather name="target" size={20} color={theme.colors.accent} />
            <Text style={styles.navTextActive}>Metas</Text>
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
      </LinearGradient>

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
            router.push("/configuracoes" as any);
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

function criarStyles(theme: any, modoClaro: boolean) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.colors.backgroundBottom },
    container: { flex: 1 },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 14,
      paddingBottom: 130,
    },

    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
    },
    headerLeft: { flexDirection: "row", alignItems: "center" },
    logoCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: modoClaro
        ? "rgba(31,174,75,0.10)"
        : "rgba(120,255,140,0.08)",
      alignItems: "center",
      justifyContent: "center",
      marginRight: 10,
    },
    headerBrand: { color: theme.colors.text, fontSize: 15, fontWeight: "800" },
    headerTitle: { color: theme.colors.accent, fontSize: 14, marginTop: 2 },

    menuButton: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: modoClaro ? "#FFFFFF" : "rgba(255,255,255,0.05)",
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      alignItems: "center",
      justifyContent: "center",
    },

    mainCard: {
      backgroundColor: theme.colors.card,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: 14,
    },

    formTitle: {
      color: theme.colors.text,
      fontSize: 16,
      fontWeight: "800",
      marginBottom: 10,
    },

    formBox: {
      borderRadius: 20,
      backgroundColor: modoClaro ? "#FFFFFF" : "rgba(5, 53, 49, 0.45)",
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: 14,
      marginBottom: 18,
    },

    fieldLabel: {
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: "800",
      marginBottom: 6,
    },

    input: {
      minHeight: 44,
      borderRadius: 12,
      backgroundColor: theme.colors.input,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: "600",
      marginBottom: 10,
    },

    createButton: {
      marginTop: 8,
      height: 48,
      borderRadius: 14,
      backgroundColor: theme.colors.accent,
      alignItems: "center",
      justifyContent: "center",
    },
    createButtonLoading: {
      opacity: 0.85,
    },
    loadingButtonContent: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
    },
    createButtonText: {
      color: theme.colors.buttonText,
      fontSize: 16,
      fontWeight: "900",
    },

    successToast: {
      position: "absolute",
      top: 14,
      left: 16,
      right: 16,
      minHeight: 76,
      borderRadius: 22,
      backgroundColor: theme.colors.accent,
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.35)",
      paddingHorizontal: 14,
      paddingVertical: 12,
      flexDirection: "row",
      alignItems: "center",
      zIndex: 100,
      elevation: 12,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.25,
      shadowRadius: 10,
    },
    successToastIcon: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: "rgba(16,50,33,0.12)",
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    successToastTextWrap: {
      flex: 1,
    },
    successToastTitle: {
      color: "#103221",
      fontSize: 15,
      fontWeight: "900",
    },
    successToastSubtitle: {
      color: "rgba(16,50,33,0.80)",
      fontSize: 12,
      fontWeight: "700",
      marginTop: 2,
    },

    listTitle: {
      color: theme.colors.text,
      fontSize: 18,
      fontWeight: "800",
      marginBottom: 10,
    },

    listBox: {
      borderRadius: 20,
      backgroundColor: modoClaro ? "#FFFFFF" : "rgba(5, 53, 49, 0.45)",
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: 12,
      minHeight: 250,
    },

    metaCard: {
      backgroundColor: modoClaro
        ? "rgba(31,174,75,0.06)"
        : "rgba(18, 77, 56, 0.55)",
      borderRadius: 18,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: 12,
      marginBottom: 14,
    },

    infoValue: {
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: "600",
      marginBottom: 8,
    },
    progressHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 2,
      marginBottom: 6,
    },
    progressTitle: {
      color: theme.colors.text,
      fontSize: 13,
      fontWeight: "900",
    },
    progressPercent: {
      color: theme.colors.accent,
      fontSize: 13,
      fontWeight: "900",
    },
    progressTrack: {
      height: 10,
      borderRadius: 999,
      backgroundColor: modoClaro ? "rgba(16,50,33,0.10)" : "rgba(0,0,0,0.28)",
      overflow: "hidden",
      marginBottom: 8,
    },
    progressFill: {
      height: "100%",
      borderRadius: 999,
      backgroundColor: theme.colors.accent,
    },
    progressMoney: {
      color: theme.colors.textSoft,
      fontSize: 12,
      fontWeight: "800",
      marginBottom: 12,
    },
    deleteButton: {
      alignSelf: "center",
      borderRadius: 8,
      backgroundColor: "#B61919",
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    deleteButtonText: {
      color: "#FFFFFF",
      fontSize: 14,
      fontWeight: "800",
    },
    emptyCard: {
      borderRadius: 16,
      backgroundColor: modoClaro
        ? "rgba(31,174,75,0.06)"
        : "rgba(10, 43, 38, 0.88)",
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: 18,
      alignItems: "center",
    },

    emptyTitle: {
      color: theme.colors.text,
      fontSize: 16,
      fontWeight: "800",
      marginBottom: 8,
      textAlign: "center",
    },

    emptyText: {
      color: theme.colors.textSoft,
      fontSize: 13,
      lineHeight: 18,
      textAlign: "center",
    },

    bottomNav: {
      position: "absolute",
      left: 18,
      right: 18,
      bottom: 14,
      height: 68,
      borderRadius: 24,
      backgroundColor: theme.colors.card,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-around",
    },
    navItem: { width: 56, alignItems: "center", justifyContent: "center" },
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
    navText: { color: theme.colors.textSoft, fontSize: 10, marginTop: 2 },

    navTextActive: {
      color: theme.colors.accent,
      fontSize: 10,
      fontWeight: "800",
      marginTop: 2,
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
      borderRightWidth: 1,
      borderRightColor: theme.colors.cardBorder,
      paddingTop: 36,
      paddingHorizontal: 18,
      paddingBottom: 28,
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
      backgroundColor: "rgba(120,255,140,0.10)",
      borderWidth: 1,
      borderColor: "rgba(120,255,140,0.18)",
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
  });
}
