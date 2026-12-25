export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      action_tokens: {
        Row: {
          assinatura_id: string | null
          created_at: string
          expires_at: string
          id: string
          purpose: string
          token_hash: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          assinatura_id?: string | null
          created_at?: string
          expires_at: string
          id?: string
          purpose: string
          token_hash: string
          used_at?: string | null
        }
        Update: {
          assinatura_id?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          purpose?: string
          token_hash?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "action_tokens_assinatura_id_fkey"
            columns: ["assinatura_id"]
            isOneToOne: false
            referencedRelation: "assinaturas"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_log: {
        Row: {
          action: string
          admin_id: string | null
          after: Json | null
          before: Json | null
          created_at: string
          id: string
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          admin_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      assinatura_ciclos: {
        Row: {
          assinatura_id: string
          codigo_rastreio: string | null
          created_at: string
          despachado_em: string | null
          despachar_ate: string | null
          endereco_snapshot: Json | null
          id: string
          numero: number
          observacoes: string | null
          periodo_ref: string
          preferencias_snapshot: Json | null
          status: Database["public"]["Enums"]["status_ciclo"]
          transportadora: string | null
          updated_at: string
          url_rastreio: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assinatura_id: string
          codigo_rastreio?: string | null
          created_at?: string
          despachado_em?: string | null
          despachar_ate?: string | null
          endereco_snapshot?: Json | null
          id?: string
          numero?: number
          observacoes?: string | null
          periodo_ref: string
          preferencias_snapshot?: Json | null
          status?: Database["public"]["Enums"]["status_ciclo"]
          transportadora?: string | null
          updated_at?: string
          url_rastreio?: string | null
          user_id: string
        }
        Update: {
          assinatura_id?: string
          codigo_rastreio?: string | null
          created_at?: string
          despachado_em?: string | null
          despachar_ate?: string | null
          endereco_snapshot?: Json | null
          id?: string
          numero?: number
          observacoes?: string | null
          periodo_ref?: string
          preferencias_snapshot?: Json | null
          status?: Database["public"]["Enums"]["status_ciclo"]
          transportadora?: string | null
          updated_at?: string
          url_rastreio?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assinatura_ciclos_assinatura_id_fkey"
            columns: ["assinatura_id"]
            isOneToOne: false
            referencedRelation: "assinaturas"
            referencedColumns: ["id"]
          },
        ]
      }
      assinaturas: {
        Row: {
          cafe_surpresa: boolean | null
          cancela_em: string | null
          created_at: string
          endereco_entrega: Json | null
          endereco_id: string | null
          id: string
          metodo_preparo: string | null
          moagem: Database["public"]["Enums"]["tipo_moagem"] | null
          preco: number
          produto_id: string | null
          proxima_entrega: string | null
          status: Database["public"]["Enums"]["status_assinatura"]
          stripe_price_id: string | null
          stripe_subscription_id: string | null
          telefone_contato: string | null
          tipo: Database["public"]["Enums"]["tipo_assinatura"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cafe_surpresa?: boolean | null
          cancela_em?: string | null
          created_at?: string
          endereco_entrega?: Json | null
          endereco_id?: string | null
          id?: string
          metodo_preparo?: string | null
          moagem?: Database["public"]["Enums"]["tipo_moagem"] | null
          preco: number
          produto_id?: string | null
          proxima_entrega?: string | null
          status?: Database["public"]["Enums"]["status_assinatura"]
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          telefone_contato?: string | null
          tipo: Database["public"]["Enums"]["tipo_assinatura"]
          updated_at?: string
          user_id: string
        }
        Update: {
          cafe_surpresa?: boolean | null
          cancela_em?: string | null
          created_at?: string
          endereco_entrega?: Json | null
          endereco_id?: string | null
          id?: string
          metodo_preparo?: string | null
          moagem?: Database["public"]["Enums"]["tipo_moagem"] | null
          preco?: number
          produto_id?: string | null
          proxima_entrega?: string | null
          status?: Database["public"]["Enums"]["status_assinatura"]
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          telefone_contato?: string | null
          tipo?: Database["public"]["Enums"]["tipo_assinatura"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assinaturas_endereco_id_fkey"
            columns: ["endereco_id"]
            isOneToOne: false
            referencedRelation: "enderecos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assinaturas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacoes: {
        Row: {
          aprovado: boolean
          aroma: number | null
          comentario: string | null
          compra_verificada: boolean | null
          created_at: string
          finalizacao: number | null
          id: string
          nota: number
          produto_id: string
          resposta_admin: string | null
          resposta_admin_at: string | null
          sabor: number | null
          titulo: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aprovado?: boolean
          aroma?: number | null
          comentario?: string | null
          compra_verificada?: boolean | null
          created_at?: string
          finalizacao?: number | null
          id?: string
          nota: number
          produto_id: string
          resposta_admin?: string | null
          resposta_admin_at?: string | null
          sabor?: number | null
          titulo?: string | null
          user_id: string
        }
        Update: {
          aprovado?: boolean
          aroma?: number | null
          comentario?: string | null
          compra_verificada?: boolean | null
          created_at?: string
          finalizacao?: number | null
          id?: string
          nota?: number
          produto_id?: string
          resposta_admin?: string | null
          resposta_admin_at?: string | null
          sabor?: number | null
          titulo?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      banners: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          imagem_url: string | null
          link: string | null
          ordem: number
          subtitulo: string | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          imagem_url?: string | null
          link?: string | null
          ordem?: number
          subtitulo?: string | null
          titulo: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          imagem_url?: string | null
          link?: string | null
          ordem?: number
          subtitulo?: string | null
          titulo?: string
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          autor_id: string | null
          conteudo: string | null
          created_at: string
          id: string
          imagem_url: string | null
          publicado: boolean
          resumo: string | null
          slug: string
          tags: string[] | null
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          conteudo?: string | null
          created_at?: string
          id?: string
          imagem_url?: string | null
          publicado?: boolean
          resumo?: string | null
          slug: string
          tags?: string[] | null
          titulo: string
          updated_at?: string
        }
        Update: {
          autor_id?: string | null
          conteudo?: string | null
          created_at?: string
          id?: string
          imagem_url?: string | null
          publicado?: boolean
          resumo?: string | null
          slug?: string
          tags?: string[] | null
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      carts: {
        Row: {
          items: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          items?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          items?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      categorias: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          id: string
          imagem_url: string | null
          nome: string
          ordem: number
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          imagem_url?: string | null
          nome: string
          ordem?: number
          slug: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          imagem_url?: string | null
          nome?: string
          ordem?: number
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      collection_produtos: {
        Row: {
          collection_id: string
          id: string
          ordem: number
          produto_id: string
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          id?: string
          ordem?: number
          produto_id: string
        }
        Update: {
          collection_id?: string
          id?: string
          ordem?: number
          produto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collection_produtos_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collection_produtos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          id: string
          imagem_url: string | null
          nome: string
          ordem: number
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          imagem_url?: string | null
          nome: string
          ordem?: number
          slug: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          imagem_url?: string | null
          nome?: string
          ordem?: number
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          assunto: string | null
          created_at: string
          email: string
          id: string
          mensagem: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          assunto?: string | null
          created_at?: string
          email: string
          id?: string
          mensagem: string
          nome: string
        }
        Update: {
          assunto?: string | null
          created_at?: string
          email?: string
          id?: string
          mensagem?: string
          nome?: string
        }
        Relationships: []
      }
      cupons: {
        Row: {
          ativo: boolean
          codigo: string
          created_at: string
          desconto_percentual: number | null
          desconto_valor: number | null
          id: string
          tipo: string
          usos_restantes: number | null
          valido_ate: string | null
          valor_minimo: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo: string
          created_at?: string
          desconto_percentual?: number | null
          desconto_valor?: number | null
          id?: string
          tipo?: string
          usos_restantes?: number | null
          valido_ate?: string | null
          valor_minimo?: number | null
        }
        Update: {
          ativo?: boolean
          codigo?: string
          created_at?: string
          desconto_percentual?: number | null
          desconto_valor?: number | null
          id?: string
          tipo?: string
          usos_restantes?: number | null
          valido_ate?: string | null
          valor_minimo?: number | null
        }
        Relationships: []
      }
      enderecos: {
        Row: {
          apelido: string | null
          bairro: string
          cep: string
          cidade: string
          complemento: string | null
          created_at: string
          estado: string
          id: string
          logradouro: string
          numero: string
          principal: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          apelido?: string | null
          bairro: string
          cep: string
          cidade: string
          complemento?: string | null
          created_at?: string
          estado: string
          id?: string
          logradouro: string
          numero: string
          principal?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          apelido?: string | null
          bairro?: string
          cep?: string
          cidade?: string
          complemento?: string | null
          created_at?: string
          estado?: string
          id?: string
          logradouro?: string
          numero?: string
          principal?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      envios: {
        Row: {
          ciclo_id: string | null
          codigo_rastreio: string | null
          created_at: string
          criado_por: string | null
          custo: number | null
          erro: string | null
          etiqueta_url: string | null
          id: string
          me_order_id: string | null
          pedido_id: string | null
          servico: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ciclo_id?: string | null
          codigo_rastreio?: string | null
          created_at?: string
          criado_por?: string | null
          custo?: number | null
          erro?: string | null
          etiqueta_url?: string | null
          id?: string
          me_order_id?: string | null
          pedido_id?: string | null
          servico?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          ciclo_id?: string | null
          codigo_rastreio?: string | null
          created_at?: string
          criado_por?: string | null
          custo?: number | null
          erro?: string | null
          etiqueta_url?: string | null
          id?: string
          me_order_id?: string | null
          pedido_id?: string | null
          servico?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "envios_ciclo_id_fkey"
            columns: ["ciclo_id"]
            isOneToOne: true
            referencedRelation: "assinatura_ciclos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "envios_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: true
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      favoritos: {
        Row: {
          created_at: string
          id: string
          produto_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          produto_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          produto_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favoritos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      itens_pedido: {
        Row: {
          id: string
          pedido_id: string
          preco_unitario: number
          produto_id: string
          quantidade: number
          subtotal: number
          variante_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          pedido_id: string
          preco_unitario: number
          produto_id: string
          quantidade: number
          subtotal: number
          variante_id?: string | null
        }
        Update: {
          id?: string
          pedido_id?: string
          preco_unitario?: number
          produto_id?: string
          quantidade?: number
          subtotal?: number
          variante_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "itens_pedido_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_pedido_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_pedido_variante_id_fkey"
            columns: ["variante_id"]
            isOneToOne: false
            referencedRelation: "variantes"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_subscribers: {
        Row: {
          confirmation_token: string
          confirmed: boolean
          confirmed_at: string | null
          created_at: string
          email: string
          id: string
          unsubscribed_at: string | null
        }
        ComputedFields: never
        Insert: {
          confirmation_token?: string
          confirmed?: boolean
          confirmed_at?: string | null
          created_at?: string
          email: string
          id?: string
          unsubscribed_at?: string | null
        }
        Update: {
          confirmation_token?: string
          confirmed?: boolean
          confirmed_at?: string | null
          created_at?: string
          email?: string
          id?: string
          unsubscribed_at?: string | null
        }
        Relationships: []
      }
      notification_log: {
        Row: {
          assinatura_id: string | null
          assunto: string | null
          canal: string
          ciclo_id: string | null
          created_at: string
          destinatario: string
          id: string
          pedido_id: string | null
          provider_message_id: string | null
          sent_at: string | null
          status: string
          tentativas: number
          tipo: string
          ultimo_erro: string | null
        }
        ComputedFields: never
        Insert: {
          assinatura_id?: string | null
          assunto?: string | null
          canal?: string
          ciclo_id?: string | null
          created_at?: string
          destinatario: string
          id?: string
          pedido_id?: string | null
          provider_message_id?: string | null
          sent_at?: string | null
          status?: string
          tentativas?: number
          tipo: string
          ultimo_erro?: string | null
        }
        Update: {
          assinatura_id?: string | null
          assunto?: string | null
          canal?: string
          ciclo_id?: string | null
          created_at?: string
          destinatario?: string
          id?: string
          pedido_id?: string | null
          provider_message_id?: string | null
          sent_at?: string | null
          status?: string
          tentativas?: number
          tipo?: string
          ultimo_erro?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notification_log_assinatura_id_fkey"
            columns: ["assinatura_id"]
            isOneToOne: false
            referencedRelation: "assinaturas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_log_ciclo_id_fkey"
            columns: ["ciclo_id"]
            isOneToOne: false
            referencedRelation: "assinatura_ciclos"
            referencedColumns: ["id"]
          },
        ]
      }
      notify_restock: {
        Row: {
          created_at: string
          email: string
          id: string
          notified_at: string | null
          produto_id: string
          user_id: string | null
          variante_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          notified_at?: string | null
          produto_id: string
          user_id?: string | null
          variante_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          notified_at?: string | null
          produto_id?: string
          user_id?: string | null
          variante_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notify_restock_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notify_restock_variante_id_fkey"
            columns: ["variante_id"]
            isOneToOne: false
            referencedRelation: "variantes"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          created_at: string
          id: string
          observacao: string | null
          pedido_id: string
          status_anterior: string | null
          status_novo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          observacao?: string | null
          pedido_id: string
          status_anterior?: string | null
          status_novo: string
        }
        Update: {
          created_at?: string
          id?: string
          observacao?: string | null
          pedido_id?: string
          status_anterior?: string | null
          status_novo?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos: {
        Row: {
          abandoned_email_sent_at: string | null
          codigo_rastreamento: string | null
          created_at: string
          cupom_id: string | null
          desconto: number | null
          email_visitante: string | null
          endereco_entrega: Json | null
          frete: number | null
          id: string
          mensagem_presente: string | null
          metodo_pagamento: string | null
          order_number: number | null
          presente: boolean | null
          review_email_sent_at: string | null
          status: Database["public"]["Enums"]["status_pedido"]
          stripe_payment_intent: string | null
          stripe_session_id: string | null
          subtotal: number
          total: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          abandoned_email_sent_at?: string | null
          codigo_rastreamento?: string | null
          created_at?: string
          cupom_id?: string | null
          desconto?: number | null
          email_visitante?: string | null
          endereco_entrega?: Json | null
          frete?: number | null
          id?: string
          mensagem_presente?: string | null
          metodo_pagamento?: string | null
          order_number?: number | null
          presente?: boolean | null
          review_email_sent_at?: string | null
          status?: Database["public"]["Enums"]["status_pedido"]
          stripe_payment_intent?: string | null
          stripe_session_id?: string | null
          subtotal: number
          total: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          abandoned_email_sent_at?: string | null
          codigo_rastreamento?: string | null
          created_at?: string
          cupom_id?: string | null
          desconto?: number | null
          email_visitante?: string | null
          endereco_entrega?: Json | null
          frete?: number | null
          id?: string
          mensagem_presente?: string | null
          metodo_pagamento?: string | null
          order_number?: number | null
          presente?: boolean | null
          review_email_sent_at?: string | null
          status?: Database["public"]["Enums"]["status_pedido"]
          stripe_payment_intent?: string | null
          stripe_session_id?: string | null
          subtotal?: number
          total?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_cupom_id_fkey"
            columns: ["cupom_id"]
            isOneToOne: false
            referencedRelation: "cupons"
            referencedColumns: ["id"]
          },
        ]
      }
      pontos_fidelidade: {
        Row: {
          created_at: string
          descricao: string | null
          id: string
          pedido_id: string | null
          pontos: number
          tipo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao?: string | null
          id?: string
          pedido_id?: string | null
          pontos: number
          tipo: string
          user_id: string
        }
        Update: {
          created_at?: string
          descricao?: string | null
          id?: string
          pedido_id?: string | null
          pontos?: number
          tipo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pontos_fidelidade_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_imagens: {
        Row: {
          alt_text: string | null
          id: string
          ordem: number
          principal: boolean
          produto_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          id?: string
          ordem?: number
          principal?: boolean
          produto_id: string
          url: string
        }
        Update: {
          alt_text?: string | null
          id?: string
          ordem?: number
          principal?: boolean
          produto_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_imagens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos: {
        Row: {
          acidez: number | null
          altitude: string | null
          ativo: boolean
          categoria_id: string | null
          corpo: number | null
          created_at: string
          descricao: string | null
          descricao_sensorial: string | null
          destaque: boolean
          docura: number | null
          estoque: number
          estoque_minimo: number
          id: string
          intensidade: number | null
          nome: string
          notas_sensoriais: string[] | null
          origem: string | null
          peso_padrao: number | null
          preco: number
          preco_promocional: number | null
          processo: string | null
          retrogosto: number | null
          safra: string | null
          sca_score: number | null
          sku: string | null
          slug: string
          tipo_torra: Database["public"]["Enums"]["tipo_torra"] | null
          updated_at: string
          variedade: string | null
        }
        ComputedFields: never
        Insert: {
          acidez?: number | null
          altitude?: string | null
          ativo?: boolean
          categoria_id?: string | null
          corpo?: number | null
          created_at?: string
          descricao?: string | null
          descricao_sensorial?: string | null
          destaque?: boolean
          docura?: number | null
          estoque?: number
          estoque_minimo?: number
          id?: string
          intensidade?: number | null
          nome: string
          notas_sensoriais?: string[] | null
          origem?: string | null
          peso_padrao?: number | null
          preco: number
          preco_promocional?: number | null
          processo?: string | null
          retrogosto?: number | null
          safra?: string | null
          sca_score?: number | null
          sku?: string | null
          slug: string
          tipo_torra?: Database["public"]["Enums"]["tipo_torra"] | null
          updated_at?: string
          variedade?: string | null
        }
        Update: {
          acidez?: number | null
          altitude?: string | null
          ativo?: boolean
          categoria_id?: string | null
          corpo?: number | null
          created_at?: string
          descricao?: string | null
          descricao_sensorial?: string | null
          destaque?: boolean
          docura?: number | null
          estoque?: number
          estoque_minimo?: number
          id?: string
          intensidade?: number | null
          nome?: string
          notas_sensoriais?: string[] | null
          origem?: string | null
          peso_padrao?: number | null
          preco?: number
          preco_promocional?: number | null
          processo?: string | null
          retrogosto?: number | null
          safra?: string | null
          sca_score?: number | null
          sku?: string | null
          slug?: string
          tipo_torra?: Database["public"]["Enums"]["tipo_torra"] | null
          updated_at?: string
          variedade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "produtos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          cpf: string | null
          created_at: string
          full_name: string | null
          id: string
          loyalty_tier: string | null
          phone: string | null
          preferred_grind: string | null
          preferred_roast: string | null
          stripe_customer_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          cpf?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          loyalty_tier?: string | null
          phone?: string | null
          preferred_grind?: string | null
          preferred_roast?: string | null
          stripe_customer_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          cpf?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          loyalty_tier?: string | null
          phone?: string | null
          preferred_grind?: string | null
          preferred_roast?: string | null
          stripe_customer_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          count: number
          created_at: string
          id: string
          key: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          created_at?: string
          id?: string
          key: string
          window_start?: string
        }
        Update: {
          count?: number
          created_at?: string
          id?: string
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      regras_frete_gratis: {
        Row: {
          ativa: boolean
          created_at: string
          id: string
          nome: string
          prioridade: number
          uf: string | null
          updated_at: string
          valor_minimo: number
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          created_at?: string
          id?: string
          nome: string
          prioridade?: number
          uf?: string | null
          updated_at?: string
          valor_minimo?: number
        }
        Update: {
          ativa?: boolean
          created_at?: string
          id?: string
          nome?: string
          prioridade?: number
          uf?: string | null
          updated_at?: string
          valor_minimo?: number
        }
        Relationships: []
      }
      tv_screens: {
        Row: {
          cached_bytes: number | null
          cached_count: number | null
          created_at: string
          current_item: string | null
          device_id: string
          eligible_count: number | null
          height: number | null
          label: string
          last_completed_item: string | null
          last_progress_at: string | null
          last_seen_at: string | null
          playback_state: string | null
          playlist_revision: string | null
          position_seconds: number | null
          quality_mode: string | null
          revoked_at: string | null
          snapshot_age_seconds: number | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          cached_bytes?: number | null
          cached_count?: number | null
          created_at?: string
          current_item?: string | null
          device_id: string
          eligible_count?: number | null
          height?: number | null
          label: string
          last_completed_item?: string | null
          last_progress_at?: string | null
          last_seen_at?: string | null
          playback_state?: string | null
          playlist_revision?: string | null
          position_seconds?: number | null
          quality_mode?: string | null
          revoked_at?: string | null
          snapshot_age_seconds?: number | null
          width?: number | null
        }
        Update: {
          cached_bytes?: number | null
          cached_count?: number | null
          created_at?: string
          current_item?: string | null
          device_id?: string
          eligible_count?: number | null
          height?: number | null
          label?: string
          last_completed_item?: string | null
          last_progress_at?: string | null
          last_seen_at?: string | null
          playback_state?: string | null
          playlist_revision?: string | null
          position_seconds?: number | null
          quality_mode?: string | null
          revoked_at?: string | null
          snapshot_age_seconds?: number | null
          width?: number | null
        }
        Relationships: []
      }
      tv_videos: {
        Row: {
          active: boolean
          archived_at: string | null
          created_at: string
          credit: string | null
          fallback_url: string | null
          fit: string
          id: string
          max_duration_seconds: number | null
          palette: string | null
          poster_url: string | null
          protect_qr: boolean
          protect_text: boolean
          protect_zoom: boolean
          rotation_group: string | null
          sort_order: number
          source_type: string
          source_url: string | null
          storage_path: string | null
          title: string
          transition_ms: number | null
          transition_profile: string | null
          url: string
          youtube_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          archived_at?: string | null
          created_at?: string
          credit?: string | null
          fallback_url?: string | null
          fit?: string
          id?: string
          max_duration_seconds?: number | null
          palette?: string | null
          poster_url?: string | null
          protect_qr?: boolean
          protect_text?: boolean
          protect_zoom?: boolean
          rotation_group?: string | null
          sort_order?: number
          source_type?: string
          source_url?: string | null
          storage_path?: string | null
          title: string
          transition_ms?: number | null
          transition_profile?: string | null
          url: string
          youtube_id?: string | null
        }
        Update: {
          active?: boolean
          archived_at?: string | null
          created_at?: string
          credit?: string | null
          fallback_url?: string | null
          fit?: string
          id?: string
          max_duration_seconds?: number | null
          palette?: string | null
          poster_url?: string | null
          protect_qr?: boolean
          protect_text?: boolean
          protect_zoom?: boolean
          rotation_group?: string | null
          sort_order?: number
          source_type?: string
          source_url?: string | null
          storage_path?: string | null
          title?: string
          transition_ms?: number | null
          transition_profile?: string | null
          url?: string
          youtube_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      variantes: {
        Row: {
          ativo: boolean
          estoque: number
          id: string
          moagem: Database["public"]["Enums"]["tipo_moagem"]
          peso: number
          preco: number
          produto_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          estoque?: number
          id?: string
          moagem: Database["public"]["Enums"]["tipo_moagem"]
          peso: number
          preco: number
          produto_id: string
        }
        Update: {
          ativo?: boolean
          estoque?: number
          id?: string
          moagem?: Database["public"]["Enums"]["tipo_moagem"]
          peso?: number
          preco?: number
          produto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "variantes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_events: {
        Row: {
          event_id: string
          event_type: string | null
          processed_at: string
          provider: string
        }
        ComputedFields: never
        Insert: {
          event_id: string
          event_type?: string | null
          processed_at?: string
          provider?: string
        }
        Update: {
          event_id?: string
          event_type?: string | null
          processed_at?: string
          provider?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_loyalty_tier: { Args: { _user_id: string }; Returns: string }
      check_rate_limit: {
        Args: { _key: string; _max_requests: number; _window_seconds: number }
        Returns: boolean
      }
      get_user_points: { Args: { _user_id: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      preview_coupon: {
        Args: { _codigo: string; _subtotal: number }
        Returns: {
          desconto: number
          motivo: string
          tipo: string
        }[]
      }
      redeem_coupon: {
        Args: { _codigo: string; _subtotal: number }
        Returns: {
          codigo: string
          cupom_id: string
          desconto: number
          motivo: string
          tipo: string
        }[]
      }
      redeem_points: { Args: { _pontos: number }; Returns: string }
      reorder_tv_videos: {
        Args: { p_expected_ids: string[]; p_ordered_ids: string[] }
        Returns: undefined
      }
      tv_pair_screen: {
        Args: { p_label: string }
        Returns: {
          device_id: string
          token: string
        }[]
      }
      tv_report_screen: {
        Args: {
          p_cached_bytes: number
          p_cached_count: number
          p_current_item: string
          p_device_id: string
          p_eligible_count: number
          p_height: number
          p_last_completed_item: string
          p_playlist_revision: string
          p_position_seconds: number
          p_quality_mode: string
          p_snapshot_age_seconds: number
          p_state: string
          p_token: string
          p_width: number
        }
        Returns: boolean
      }
      tv_require_admin: { Args: Record<PropertyKey, never>; Returns: undefined }
      tv_revoke_screen: { Args: { p_device_id: string }; Returns: boolean }
      tv_rotate_screen: {
        Args: { p_device_id: string }
        Returns: {
          device_id: string
          token: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "user"
      status_assinatura: "ativa" | "pausada" | "cancelada"
      status_ciclo:
        | "awaiting_address"
        | "ready_to_ship"
        | "shipped"
        | "delivered"
        | "problem"
      status_pedido:
        | "pendente"
        | "confirmado"
        | "preparando"
        | "enviado"
        | "entregue"
        | "cancelado"
        | "pago"
        | "torrando"
        | "embalando"
        | "saiu_para_entrega"
        | "reembolsado"
      tipo_assinatura: "mensal" | "trimestral" | "semestral"
      tipo_moagem: "graos" | "grossa" | "media" | "fina" | "extra_fina"
      tipo_torra: "clara" | "media" | "media_escura" | "escura"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      status_assinatura: ["ativa", "pausada", "cancelada"],
      status_ciclo: [
        "awaiting_address",
        "ready_to_ship",
        "shipped",
        "delivered",
        "problem",
      ],
      status_pedido: [
        "pendente",
        "confirmado",
        "preparando",
        "enviado",
        "entregue",
        "cancelado",
        "pago",
        "torrando",
        "embalando",
        "saiu_para_entrega",
        "reembolsado",
      ],
      tipo_assinatura: ["mensal", "trimestral", "semestral"],
      tipo_moagem: ["graos", "grossa", "media", "fina", "extra_fina"],
      tipo_torra: ["clara", "media", "media_escura", "escura"],
    },
  },
} as const
