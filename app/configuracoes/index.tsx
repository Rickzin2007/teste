import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_ROUTES, apiFetch } from '../../services/api';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAppTheme } from '../../contexts/ThemeContext';
import { supabase } from '../../services/supabase';

export default function ConfiguracoesScreen() {
  const router = useRouter();
  const { theme, modoClaro, alternarTema } = useAppTheme();
  const styles = criarStyles(theme, modoClaro);

  const [usuarioId, setUsuarioId] = useState<number | null>(null);
  const [fotoPerfil, setFotoPerfil] = useState<string | null>(null);
  const [nome, setNome] = useState('Usuário');
  const [email, setEmail] = useState('usuario@email.com');
  const [emailOriginal, setEmailOriginal] = useState('usuario@email.com');

  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');

  const [notificacaoEmail, setNotificacaoEmail] = useState(true);
  const [notificacaoPush, setNotificacaoPush] = useState(false);

  const [carregandoPerfil, setCarregandoPerfil] = useState(false);
  const [carregandoSenha, setCarregandoSenha] = useState(false);

  const [modalExcluirConta, setModalExcluirConta] = useState(false);
  const [senhaConfirmacao, setSenhaConfirmacao] = useState('');
  const [carregandoExcluir, setCarregandoExcluir] = useState(false);

  const [modalConfirmarEmail, setModalConfirmarEmail] = useState(false);
  const [senhaConfirmacaoEmail, setSenhaConfirmacaoEmail] = useState('');
  const [erroSenhaEmail, setErroSenhaEmail] = useState('');
  const [carregandoConfirmarEmail, setCarregandoConfirmarEmail] = useState(false);

  useEffect(() => {
    carregarUsuario();
  }, []);

  async function carregarUsuario() {
    try {
      const usuarioSalvo = await AsyncStorage.getItem('usuario');

      const idSalvo =
        (await AsyncStorage.getItem('usuario_id')) ||
        (await AsyncStorage.getItem('id_usuario')) ||
        (await AsyncStorage.getItem('user_id'));

      const usuarioLocal = usuarioSalvo ? JSON.parse(usuarioSalvo) : {};

      const id =
        Number(idSalvo) ||
        Number(usuarioLocal.id) ||
        Number(usuarioLocal.id_usuario) ||
        Number(usuarioLocal.usuario_id) ||
        Number(usuarioLocal.user_id);

      if (!id) {
        console.log('Usuário sem ID salvo:', usuarioLocal);
        return;
      }

      const emailCarregado = usuarioLocal.email || 'usuario@email.com';

      setUsuarioId(id);
      setNome(usuarioLocal.nome || usuarioLocal.name || 'Usuário');
      setEmail(emailCarregado);
      setEmailOriginal(emailCarregado);
      setFotoPerfil(usuarioLocal.fotoPerfil || null);
    } catch (error) {
      console.log('ERRO AO CARREGAR USUÁRIO:', error);
    }
  }

  async function escolherFoto() {
    try {
      const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissao.granted) {
        Alert.alert('Permissão necessária', 'Permita acesso à galeria.');
        return;
      }

      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.7,
      });

      if (resultado.canceled) return;

      const asset = resultado.assets[0];

      if (!usuarioId) {
        Alert.alert('Erro', 'Usuário não encontrado.');
        return;
      }

      const fileName = `perfil_${usuarioId}.jpg`;

      const response = await fetch(asset.uri);
      const blob = await response.blob();

      const { error } = await supabase.storage
        .from('avatars')
        .upload(fileName, blob, {
          upsert: true,
          contentType: 'image/jpeg',
        });

      if (error) throw error;

      const publicUrl =
        supabase.storage.from('avatars').getPublicUrl(fileName).data.publicUrl +
        '?t=' +
        Date.now();

      setFotoPerfil(publicUrl);

      const usuarioSalvo = await AsyncStorage.getItem('usuario');
      const usuarioAtual = usuarioSalvo ? JSON.parse(usuarioSalvo) : {};

      await AsyncStorage.setItem(
        'usuario',
        JSON.stringify({
          ...usuarioAtual,
          fotoPerfil: publicUrl,
        })
      );

      Alert.alert('Sucesso', 'Foto atualizada com sucesso.');
    } catch (err) {
      console.log('ERRO FOTO:', err);
      Alert.alert('Erro', 'Falha ao enviar imagem.');
    }
  }

  async function salvarPerfil() {
    if (!usuarioId) {
      Alert.alert('Erro', 'Usuário não encontrado.');
      return;
    }

    if (!nome.trim() || !email.trim()) {
      Alert.alert('Atenção', 'Nome e email são obrigatórios.');
      return;
    }

    if (email.trim() !== emailOriginal.trim()) {
      setErroSenhaEmail('');
      setSenhaConfirmacaoEmail('');
      setModalConfirmarEmail(true);
      return;
    }

    await salvarPerfilConfirmado(email.trim());
  }

  async function salvarPerfilConfirmado(emailFinal: string) {
    if (!usuarioId) {
      Alert.alert('Erro', 'Usuário não encontrado.');
      return;
    }

    try {
      setCarregandoPerfil(true);

      try {
        await apiFetch(API_ROUTES.USUARIO.ATUALIZAR(usuarioId), {
          method: 'PUT',
          body: JSON.stringify({
            nome: nome.trim(),
            email: emailFinal,
            fotoPerfil: fotoPerfil,
          }),
        });
      } catch (e) {
        console.log('API falhou, salvando só local:', e);
      }

      const usuarioSalvo = await AsyncStorage.getItem('usuario');
      const usuarioAtual = usuarioSalvo ? JSON.parse(usuarioSalvo) : {};

      await AsyncStorage.setItem(
        'usuario',
        JSON.stringify({
          ...usuarioAtual,
          id: usuarioId,
          nome: nome.trim(),
          email: emailFinal,
          fotoPerfil: fotoPerfil,
        })
      );

      setEmail(emailFinal);
      setEmailOriginal(emailFinal);

      Alert.alert('Sucesso', 'Perfil atualizado com sucesso.');
    } catch (error: any) {
      console.log('ERRO AO SALVAR PERFIL:', error);

      Alert.alert(
        'Erro',
        error?.message || 'Não foi possível salvar o perfil.'
      );
    } finally {
      setCarregandoPerfil(false);
    }
  }

  async function confirmarTrocaEmail() {
    if (!usuarioId) {
      setErroSenhaEmail('Usuário não encontrado. Faça login novamente.');
      return;
    }

    if (!senhaConfirmacaoEmail.trim()) {
      setErroSenhaEmail('Digite sua senha atual para confirmar.');
      return;
    }

    try {
      setCarregandoConfirmarEmail(true);
      setErroSenhaEmail('');

      await apiFetch(API_ROUTES.USUARIO.UPDATE_SENHA(usuarioId), {
        method: 'PUT',
        body: JSON.stringify({
          senha_atual: senhaConfirmacaoEmail,
          nova_senha: senhaConfirmacaoEmail,
        }),
      });

      await salvarPerfilConfirmado(email.trim());

      setModalConfirmarEmail(false);
      setSenhaConfirmacaoEmail('');
      setErroSenhaEmail('');
    } catch (error: any) {
      console.log('ERRO AO CONFIRMAR EMAIL:', error);

      setErroSenhaEmail(
        error?.data?.detail ||
          error?.data?.message ||
          error?.message ||
          'Senha incorreta. Tente novamente.'
      );
    } finally {
      setCarregandoConfirmarEmail(false);
    }
  }

  async function alterarSenha() {
    if (!usuarioId) {
      Alert.alert('Erro', 'Usuário não encontrado.');
      return;
    }

    if (!senhaAtual || !novaSenha) {
      Alert.alert('Atenção', 'Preencha a senha atual e a nova senha.');
      return;
    }

    try {
      setCarregandoSenha(true);

      const resposta = await apiFetch(API_ROUTES.USUARIO.UPDATE_SENHA(usuarioId), {
        method: 'PUT',
        body: JSON.stringify({
          senha_atual: senhaAtual,
          nova_senha: novaSenha,
        }),
      });

      setSenhaAtual('');
      setNovaSenha('');

      Alert.alert('Sucesso', resposta?.mensagem || 'Senha alterada com sucesso.');
    } catch (error: any) {
      Alert.alert(
        'Erro ao alterar senha',
        error?.data?.detail ||
          error?.data?.message ||
          error?.message ||
          'Não foi possível alterar a senha.'
      );
    } finally {
      setCarregandoSenha(false);
    }
  }

  function excluirConta() {
    setModalExcluirConta(true);
  }

  async function confirmarExclusaoConta() {
    if (!usuarioId) {
      Alert.alert('Erro', 'Usuário não encontrado.');
      return;
    }

    if (!senhaConfirmacao.trim()) {
      Alert.alert('Atenção', 'Digite sua senha para confirmar.');
      return;
    }

    try {
      setCarregandoExcluir(true);

      await apiFetch(API_ROUTES.USUARIO.UPDATE_SENHA(usuarioId), {
        method: 'PUT',
        body: JSON.stringify({
          senha_atual: senhaConfirmacao,
          nova_senha: senhaConfirmacao,
        }),
      });

      await apiFetch(API_ROUTES.USUARIO.DELETAR(usuarioId), {
        method: 'DELETE',
      });

      await AsyncStorage.clear();

      setModalExcluirConta(false);
      setSenhaConfirmacao('');

      Alert.alert('Conta excluída', 'Sua conta foi apagada com sucesso.');

      router.replace('/(auth)/login');
    } catch (error: any) {
      console.log('ERRO AO EXCLUIR CONTA:', error);

      Alert.alert(
        'Erro ao excluir conta',
        error?.data?.detail ||
          error?.data?.message ||
          error?.message ||
          'Senha incorreta ou não foi possível excluir a conta.'
      );
    } finally {
      setCarregandoExcluir(false);
    }
  }

  async function sair() {
    await AsyncStorage.clear();
    router.replace('/(auth)/login');
  }

  function voltarParaHome() {
    router.replace('/(tabs)/home');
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
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={voltarParaHome}>
              <Ionicons name="arrow-back" size={20} color={theme.colors.accent} />
            </TouchableOpacity>

            <View>
              <Text style={styles.headerBrand}>ECO CONTROL</Text>
              <Text style={styles.headerTitle}>Configurações</Text>
            </View>


          </View>

          <View style={styles.profileCard}>
            <TouchableOpacity style={styles.avatarBox} onPress={escolherFoto}>
              {fotoPerfil ? (
                <Image source={{ uri: fotoPerfil }} style={styles.avatarImage} />
              ) : (
                <Ionicons name="person-outline" size={42} color={theme.colors.accent} />
              )}

              <View style={styles.cameraBadge}>
                <Feather name="camera" size={14} color="#103221" />
              </View>
            </TouchableOpacity>

            <Text style={styles.profileTitle}>Editar perfil</Text>

            <Text style={styles.label}>Nome</Text>
            <TextInput
              value={nome}
              onChangeText={setNome}
              placeholder="Digite seu nome"
              placeholderTextColor={theme.colors.placeholder}
              style={styles.input}
            />

            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Digite seu email"
              placeholderTextColor={theme.colors.placeholder}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />

            <TouchableOpacity
              style={[styles.saveButton, carregandoPerfil && styles.saveButtonLoading]}
              onPress={salvarPerfil}
              disabled={carregandoPerfil}
              activeOpacity={0.85}
            >
              {carregandoPerfil ? (
                <View style={styles.loadingButtonContent}>
                  <ActivityIndicator size="small" color="#103221" />
                  <Text style={styles.saveButtonText}>Salvando...</Text>
                </View>
              ) : (
                <Text style={styles.saveButtonText}>Salvar alterações</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="color-palette-outline" size={20} color={theme.colors.accent} />
              <Text style={styles.sectionTitle}>Aparência</Text>
            </View>

            <View style={styles.optionRow}>
              <View style={styles.optionTextBox}>
                <Text style={styles.optionTitle}>
                  {modoClaro ? 'Modo escuro' : 'Modo claro'}
                </Text>

                <Text style={styles.optionDescription}>
                  {modoClaro
                    ? 'Ative para usar o aplicativo com cores escuras.'
                    : 'Ative para usar o aplicativo com cores claras.'}
                </Text>
              </View>

              <Switch
                value={modoClaro}
                onValueChange={alternarTema}
                thumbColor={modoClaro ? theme.colors.accent : '#C7D6CE'}
                trackColor={{ false: '#28443A', true: '#BFE8C9' }}
              />
            </View>
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="notifications-outline" size={20} color={theme.colors.accent} />
              <Text style={styles.sectionTitle}>Notificações</Text>
            </View>

            <View style={styles.optionRow}>
              <View style={styles.optionTextBox}>
                <Text style={styles.optionTitle}>Notificações por email</Text>
                <Text style={styles.optionDescription}>
                  Receba atualizações sobre seus gastos e consumos.
                </Text>
              </View>

              <Switch
                value={notificacaoEmail}
                onValueChange={setNotificacaoEmail}
                thumbColor={notificacaoEmail ? '#7AF46C' : '#C7D6CE'}
                trackColor={{ false: '#28443A', true: '#245C3B' }}
              />
            </View>

            <View style={styles.optionRow}>
              <View style={styles.optionTextBox}>
                <Text style={styles.optionTitle}>Notificações push</Text>
                <Text style={styles.optionDescription}>
                  Alertas sobre gastos acima da média.
                </Text>
              </View>

              <Switch
                value={notificacaoPush}
                onValueChange={setNotificacaoPush}
                thumbColor={notificacaoPush ? '#7AF46C' : '#C7D6CE'}
                trackColor={{ false: '#28443A', true: '#245C3B' }}
              />
            </View>
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="shield-checkmark-outline" size={20} color={theme.colors.accent} />
              <Text style={styles.sectionTitle}>Privacidade e segurança</Text>
            </View>

            <Text style={styles.label}>Senha atual</Text>
            <TextInput
              value={senhaAtual}
              onChangeText={setSenhaAtual}
              placeholder="Digite sua senha atual"
              placeholderTextColor={theme.colors.placeholder}
              secureTextEntry
              style={styles.input}
            />

            <Text style={styles.label}>Nova senha</Text>
            <TextInput
              value={novaSenha}
              onChangeText={setNovaSenha}
              placeholder="Digite a nova senha"
              placeholderTextColor={theme.colors.placeholder}
              secureTextEntry
              style={styles.input}
            />

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={alterarSenha}
              disabled={carregandoSenha}
            >
              <Text style={styles.secondaryButtonText}>
                {carregandoSenha ? 'Alterando...' : 'Alterar senha'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.deleteButton} onPress={excluirConta}>
              <Text style={styles.deleteButtonText}>Excluir conta</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="information-circle-outline" size={20} color={theme.colors.accent} />
              <Text style={styles.sectionTitle}>Sobre o App</Text>
            </View>

            <Text style={styles.aboutText}>Versão: 1.0.0</Text>
            <Text style={styles.aboutText}>
              EcoControl - Controle seus gastos de forma sustentável.
            </Text>

            <TouchableOpacity style={styles.linkButton}>
              <Text style={styles.linkText}>Termo de Uso</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.linkButton}>
              <Text style={styles.linkText}>Política de Privacidade</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.linkButton}>
              <Text style={styles.linkText}>Ajuda e Suporte</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.logoutButton} onPress={sair}>
            <Feather name="log-out" size={18} color="#FF6B6B" />
            <Text style={styles.logoutText}>Sair</Text>
          </TouchableOpacity>
        </ScrollView>

        {modalConfirmarEmail && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <View style={styles.modalEmailIconBox}>
                <Feather name="mail" size={34} color="#103221" />
              </View>

              <Text style={styles.modalTitle}>Confirmar troca de email</Text>

              <Text style={styles.modalDescription}>
                Para sua segurança, digite sua senha atual antes de alterar o email da conta.
              </Text>

              <View style={styles.emailInfoBox}>
                <Text style={styles.emailInfoLabel}>Email atual</Text>
                <Text style={styles.emailInfoValue}>{emailOriginal}</Text>

                <Text style={styles.emailInfoLabel}>Novo email</Text>
                <Text style={styles.emailInfoValue}>{email}</Text>
              </View>

              <TextInput
                value={senhaConfirmacaoEmail}
                onChangeText={(texto) => {
                  setSenhaConfirmacaoEmail(texto);
                  setErroSenhaEmail('');
                }}
                placeholder="Digite sua senha atual"
                placeholderTextColor={theme.colors.placeholder}
                secureTextEntry
                style={styles.input}
              />

              {erroSenhaEmail ? (
                <View style={styles.errorBox}>
                  <Feather name="alert-circle" size={16} color="#FF4D4D" />
                  <Text style={styles.errorText}>{erroSenhaEmail}</Text>
                </View>
              ) : null}

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => {
                    setModalConfirmarEmail(false);
                    setSenhaConfirmacaoEmail('');
                    setErroSenhaEmail('');
                    setEmail(emailOriginal);
                  }}
                  disabled={carregandoConfirmarEmail}
                >
                  <Text style={styles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.confirmEmailButton}
                  onPress={confirmarTrocaEmail}
                  disabled={carregandoConfirmarEmail}
                >
                  <Text style={styles.confirmEmailButtonText}>
                    {carregandoConfirmarEmail ? 'Confirmando...' : 'Confirmar'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {modalExcluirConta && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <View style={styles.modalIconBox}>
                <Ionicons name="warning-outline" size={34} color="#FFFFFF" />
              </View>

              <Text style={styles.modalTitle}>Confirmar exclusão</Text>

              <Text style={styles.modalDescription}>
                Digite sua senha para excluir permanentemente sua conta.
                Essa ação não poderá ser desfeita.
              </Text>

              <TextInput
                value={senhaConfirmacao}
                onChangeText={setSenhaConfirmacao}
                placeholder="Digite sua senha"
                placeholderTextColor={theme.colors.placeholder}
                secureTextEntry
                style={styles.input}
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => {
                    setModalExcluirConta(false);
                    setSenhaConfirmacao('');
                  }}
                  disabled={carregandoExcluir}
                >
                  <Text style={styles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.confirmDeleteButton}
                  onPress={confirmarExclusaoConta}
                  disabled={carregandoExcluir}
                >
                  <Text style={styles.confirmDeleteButtonText}>
                    {carregandoExcluir ? 'Excluindo...' : 'Excluir'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </LinearGradient>
    </SafeAreaView>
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
      paddingBottom: 30,
    },

    saveButtonLoading: {
      opacity: 0.85,
    },

    loadingButtonContent: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
    },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 16,
      gap: 12,
    },

    backButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: modoClaro
        ? 'rgba(31,174,75,0.10)'
        : 'rgba(120,255,140,0.08)',
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      alignItems: 'center',
      justifyContent: 'center',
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
      fontWeight: '700',
    },

    menuButton: {
      marginLeft: 'auto',
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: modoClaro ? '#FFFFFF' : 'rgba(255,255,255,0.05)',
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },

    profileCard: {
      borderRadius: 24,
      backgroundColor: theme.colors.card,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: 16,
      marginBottom: 16,
    },

    avatarBox: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: modoClaro
        ? 'rgba(31,174,75,0.08)'
        : 'rgba(0,0,0,0.20)',
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'center',
      marginBottom: 12,
    },

    avatarImage: {
      width: 96,
      height: 96,
      borderRadius: 48,
    },

    cameraBadge: {
      position: 'absolute',
      right: 2,
      bottom: 2,
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: theme.colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },

    profileTitle: {
      color: theme.colors.text,
      fontSize: 18,
      fontWeight: '900',
      textAlign: 'center',
      marginBottom: 14,
    },

    label: {
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: '800',
      marginBottom: 6,
    },

    input: {
      height: 48,
      borderRadius: 14,
      backgroundColor: theme.colors.input,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      paddingHorizontal: 12,
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: '600',
      marginBottom: 12,
    },

    saveButton: {
      height: 50,
      borderRadius: 16,
      backgroundColor: theme.colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 4,
    },

    saveButtonText: {
      color: theme.colors.buttonText,
      fontSize: 16,
      fontWeight: '900',
    },

    sectionCard: {
      borderRadius: 24,
      backgroundColor: theme.colors.card,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: 16,
      marginBottom: 16,
    },

    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 14,
    },

    sectionTitle: {
      color: theme.colors.text,
      fontSize: 17,
      fontWeight: '900',
      marginLeft: 8,
    },

    optionRow: {
      minHeight: 72,
      borderRadius: 16,
      backgroundColor: modoClaro
        ? 'rgba(16,50,33,0.05)'
        : 'rgba(0,0,0,0.14)',
      borderWidth: 1,
      borderColor: modoClaro
        ? 'rgba(16,50,33,0.08)'
        : 'rgba(255,255,255,0.04)',
      padding: 12,
      marginBottom: 10,
      flexDirection: 'row',
      alignItems: 'center',
    },

    optionTextBox: {
      flex: 1,
      paddingRight: 10,
    },

    optionTitle: {
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: '800',
      marginBottom: 4,
    },

    optionDescription: {
      color: theme.colors.textSoft,
      fontSize: 12,
      lineHeight: 16,
    },

    secondaryButton: {
      height: 46,
      borderRadius: 14,
      backgroundColor: modoClaro
        ? 'rgba(16,50,33,0.06)'
        : 'rgba(255,255,255,0.08)',
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10,
    },

    secondaryButtonText: {
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: '800',
    },

    deleteButton: {
      height: 46,
      borderRadius: 14,
      backgroundColor: '#E73535',
      alignItems: 'center',
      justifyContent: 'center',
    },

    deleteButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '900',
    },

    aboutText: {
      color: theme.colors.textSoft,
      fontSize: 13,
      lineHeight: 19,
      marginBottom: 10,
    },

    linkButton: {
      paddingVertical: 8,
    },

    linkText: {
      color: theme.colors.accent,
      fontSize: 14,
      fontWeight: '800',
    },

    logoutButton: {
      height: 50,
      borderRadius: 16,
      backgroundColor: 'rgba(255,107,107,0.10)',
      borderWidth: 1,
      borderColor: 'rgba(255,107,107,0.24)',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      marginBottom: 16,
    },

    logoutText: {
      color: '#FF6B6B',
      fontSize: 15,
      fontWeight: '900',
      marginLeft: 8,
    },

    modalOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.65)',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 999,
      elevation: 999,
    },

    modalBox: {
      width: '86%',
      borderRadius: 22,
      backgroundColor: theme.colors.card,
      padding: 18,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
    },

    modalIconBox: {
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor: '#E73535',
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'center',
      marginBottom: 14,
    },

    modalEmailIconBox: {
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor: theme.colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'center',
      marginBottom: 14,
    },

    modalTitle: {
      color: theme.colors.text,
      fontSize: 20,
      fontWeight: '900',
      marginBottom: 10,
      textAlign: 'center',
    },

    modalDescription: {
      color: theme.colors.textSoft,
      fontSize: 14,
      lineHeight: 20,
      marginBottom: 14,
      textAlign: 'center',
    },

    emailInfoBox: {
      borderRadius: 14,
      backgroundColor: modoClaro
        ? 'rgba(16,50,33,0.05)'
        : 'rgba(255,255,255,0.06)',
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: 12,
      marginBottom: 14,
    },

    emailInfoLabel: {
      color: theme.colors.textSoft,
      fontSize: 12,
      fontWeight: '800',
      marginBottom: 3,
    },

    emailInfoValue: {
      color: theme.colors.text,
      fontSize: 13,
      fontWeight: '900',
      marginBottom: 8,
    },

    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'rgba(255,77,77,0.10)',
      borderWidth: 1,
      borderColor: 'rgba(255,77,77,0.25)',
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginBottom: 12,
      gap: 8,
    },

    errorText: {
      flex: 1,
      color: '#FF4D4D',
      fontSize: 12,
      fontWeight: '800',
    },

    modalButtons: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 10,
      gap: 10,
    },

    cancelButton: {
      flex: 1,
      height: 46,
      borderRadius: 14,
      backgroundColor: modoClaro
        ? 'rgba(16,50,33,0.08)'
        : 'rgba(255,255,255,0.08)',
      alignItems: 'center',
      justifyContent: 'center',
    },

    cancelButtonText: {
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

    confirmDeleteButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '900',
    },

    confirmEmailButton: {
      flex: 1,
      height: 46,
      borderRadius: 14,
      backgroundColor: theme.colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },

    confirmEmailButtonText: {
      color: theme.colors.buttonText,
      fontSize: 14,
      fontWeight: '900',
    },
  });
}