import com.coachrun.engine.PaceUtil;
import com.coachrun.engine.VdotEngine;

/** Écrit en JSON les résultats de la classe d'origine, pour des temps de 27 à 100 minutes. */
public class Reference {
    public static void main(String[] args) {
        VdotEngine moteur = new VdotEngine();
        int[] distances = {800, 1500, 3000, 5000, 10000, 15000, 21097, 42195};
        StringBuilder s = new StringBuilder("{\"easyPct\":" + VdotEngine.EASY_PCT
                + ",\"thresholdPct\":" + VdotEngine.THRESHOLD_PCT + ",\"cas\":[\n");
        for (int t = 27 * 60; t <= 100 * 60; t += 37) {
            double v = moteur.vdot(10000, t);
            double a = Math.round(v * 100) / 100.0;
            s.append(t == 27 * 60 ? "" : ",\n").append("{\"t\":").append(t).append(",\"vdot\":").append(v)
                    .append(",\"easy\":").append(moteur.easyPaceSecPerKm(a))
                    .append(",\"threshold\":").append(moteur.thresholdPaceSecPerKm(a))
                    .append(",\"label\":\"").append(PaceUtil.formatPace(moteur.easyPaceSecPerKm(a))).append("\",\"race\":[");
            for (int i = 0; i < distances.length; i++) {
                s.append(i == 0 ? "" : ",").append(moteur.racePaceSecPerKm(a, distances[i]));
            }
            s.append("],\"time\":[");
            for (int i = 0; i < distances.length; i++) {
                s.append(i == 0 ? "" : ",").append(moteur.timeForVdot(a, distances[i]));
            }
            s.append("]}");
        }
        System.out.println(s.append("\n]}"));
    }
}
