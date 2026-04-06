import { Pool } from 'pg';
import NotificationService from './NotificationService';

const pool = new Pool({
  connectionString: process.env.TIMESCALE_URL || 'postgresql://postgres:postgres@localhost:5432/tr069_metrics'
});

class EventCorrelation {
  
  static async checkRegionalOutage(region: string = 'GERAL') {
    try {
      const result = await pool.query(
        `SELECT COUNT(DISTINCT serial_number) as offline_count
         FROM device_metrics
         WHERE status = 'Offline'
         AND time > NOW() - INTERVAL '5 minutes'
         AND packet_loss_pct = 100`
      );

      const count = parseInt(result.rows[0].offline_count);
      
      
      if (count >= 2) {
        await NotificationService.sendRegionalAlert(region, count);
        
        
        await pool.query(
          `INSERT INTO alerts (serial_number, severity, type, message)
           VALUES ($1, 'CRITICAL', 'REGIONAL_OUTAGE', $2)`,
          ['SYSTEM_CORRELATION', `Detectado incidente regional em ${region}. Queda de ${count} dispositivos.`]
        );
      }
    } catch (err) {
      console.error('[EventCorrelation] Erro na análise regional:', err);
    }
  }
}

export default EventCorrelation;
