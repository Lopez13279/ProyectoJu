export interface Ruta {
  id: string;
  perfil_id: string;
  nombre_ruta: string;
  color_hex?: string;
  shape: string;
  created_at: string;
  updated_at: string;
  calles_ids?: string[];
}
