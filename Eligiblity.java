
import java.io.FileWriter;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Scanner;

public class Eligiblity{

    static Scanner sc = new Scanner(System.in);
    static String fileName = "placement_results.csv";

    public static void main(String[] args) {

        int choice;

        do {
            System.out.println("\n===== STUDENT PLACEMENT SYSTEM =====");
            System.out.println("1. Check Placement Eligibility");
            System.out.println("2. Search Student Record");
            System.out.println("3. View Placement Summary");
            System.out.println("4. Exit");
            System.out.print("Enter your choice: ");

            try {
                choice = Integer.parseInt(sc.nextLine());

                switch (choice) {
                    case 1:
                        checkEligibility();
                        break;

                    case 2:
                        searchStudent();
                        break;

                    case 3:
                        showSummary();
                        break;

                    case 4:
                        System.out.println("Thank you for using the system!");
                        break;

                    default:
                        System.out.println("Invalid choice. Try again.");
                }

            } catch (NumberFormatException e) {
                System.out.println("Please enter a number from 1 to 4.");
                choice = 0;
            }

        } while (choice != 4);

        sc.close();
    }

    static void checkEligibility() {

        System.out.print("Enter student name: ");
        String name = sc.nextLine().trim();

        if (name.isEmpty()) {
            System.out.println("Name cannot be empty.");
            return;
        }

        double cgpa;
        double tenth;
        double twelfth;
        int backlogs;

        try {
            System.out.print("Enter CGPA (0 to 10): ");
            cgpa = Double.parseDouble(sc.nextLine());

            System.out.print("Enter 10th percentage: ");
            tenth = Double.parseDouble(sc.nextLine());

            System.out.print("Enter 12th percentage: ");
            twelfth = Double.parseDouble(sc.nextLine());

            System.out.print("Enter active backlogs: ");
            backlogs = Integer.parseInt(sc.nextLine());

        } catch (NumberFormatException e) {
            System.out.println("Invalid input. Please enter numbers correctly.");
            return;
        }

        if (cgpa < 0 || cgpa > 10 ||
                tenth < 0 || tenth > 100 ||
                twelfth < 0 || twelfth > 100 ||
                backlogs < 0) {

            System.out.println("Invalid details. Please check the entered values.");
            return;
        }

        System.out.println("\n===== PLACEMENT REPORT =====");
        System.out.println("Student Name: " + name);

        boolean capgemini = true;
        boolean accenture = true;
        boolean tcs = true;

        System.out.println("\n--- Capgemini ---");

        if (cgpa < 7.0) {
            System.out.println("Not eligible: CGPA must be 7.0 or above.");
            capgemini = false;
        }

        if (tenth < 60) {
            System.out.println("Not eligible: 10th marks must be 60% or above.");
            capgemini = false;
        }

        if (twelfth < 60) {
            System.out.println("Not eligible: 12th marks must be 60% or above.");
            capgemini = false;
        }

        if (backlogs > 0) {
            System.out.println("Not eligible: Active backlogs are not allowed.");
            capgemini = false;
        }

        if (capgemini) {
            System.out.println("Eligible for Capgemini!");
        }

        System.out.println("\n--- Accenture ---");

        if (cgpa < 6.5) {
            System.out.println("Not eligible: CGPA must be 6.5 or above.");
            accenture = false;
        }

        if (tenth < 60) {
            System.out.println("Not eligible: 10th marks must be 60% or above.");
            accenture = false;
        }

        if (twelfth < 60) {
            System.out.println("Not eligible: 12th marks must be 60% or above.");
            accenture = false;
        }

        if (backlogs > 0) {
            System.out.println("Not eligible: Active backlogs are not allowed.");
            accenture = false;
        }

        if (accenture) {
            System.out.println("Eligible for Accenture!");
        }

        System.out.println("\n--- TCS ---");

        if (cgpa < 7.0) {
            System.out.println("Not eligible: CGPA must be 7.0 or above.");
            tcs = false;
        }

        if (tenth < 60) {
            System.out.println("Not eligible: 10th marks must be 60% or above.");
            tcs = false;
        }

        if (twelfth < 60) {
            System.out.println("Not eligible: 12th marks must be 60% or above.");
            tcs = false;
        }

        if (backlogs > 0) {
            System.out.println("Not eligible: Active backlogs are not allowed.");
            tcs = false;
        }

        if (tcs) {
            System.out.println("Eligible for TCS!");
        }

        if (!capgemini && !accenture && !tcs) {
            System.out.println("\nNot eligible for any of these companies.");
        }

        saveStudent(name, cgpa, tenth, twelfth,
                backlogs, capgemini, accenture, tcs);
    }

    static void saveStudent(String name, double cgpa,
                            double tenth, double twelfth,
                            int backlogs, boolean capgemini,
                            boolean accenture, boolean tcs) {

        try {
            boolean needsHeader = !Files.exists(Path.of(fileName))
                    || Files.size(Path.of(fileName)) == 0;

            try (FileWriter writer = new FileWriter(fileName, true)) {

                if (needsHeader) {
                    writer.write("Name,CGPA,10th,12th,Backlogs,"
                            + "Capgemini,Accenture,TCS\n");
                }

                // Escape quotes and commas in the student name.
                String safeName = "\"" +
                        name.replace("\"", "\"\"") + "\"";

                writer.write(safeName + ","
                        + cgpa + ","
                        + tenth + ","
                        + twelfth + ","
                        + backlogs + ","
                        + (capgemini ? "Eligible" : "Not Eligible") + ","
                        + (accenture ? "Eligible" : "Not Eligible") + ","
                        + (tcs ? "Eligible" : "Not Eligible")
                        + "\n");
            }

            System.out.println("Student result saved successfully!");

        } catch (IOException e) {
            System.out.println("Error saving student result.");
        }
    }

    static void searchStudent() {

        System.out.print("Enter student name to search: ");
        String searchName = sc.nextLine().trim();

        try {
            List<String> lines =
                    Files.readAllLines(Path.of(fileName));

            boolean found = false;

            for (int i = 1; i < lines.size(); i++) {
                String[] data = lines.get(i).split(",", -1);

                if (data.length >= 8) {
                    String savedName = data[0]
                            .replace("\"\"", "\"")
                            .replaceAll("^\"|\"$", "");

                    if (savedName.equalsIgnoreCase(searchName)) {
                        System.out.println("\nStudent Found!");
                        System.out.println("Name: " + savedName);
                        System.out.println("CGPA: " + data[1]);
                        System.out.println("10th: " + data[2]);
                        System.out.println("12th: " + data[3]);
                        System.out.println("Backlogs: " + data[4]);
                        System.out.println("Capgemini: " + data[5]);
                        System.out.println("Accenture: " + data[6]);
                        System.out.println("TCS: " + data[7]);

                        found = true;
                    }
                }
            }

            if (!found) {
                System.out.println("Student not found.");
            }

        } catch (IOException e) {
            System.out.println("Could not read the CSV file.");
        }
    }

    static void showSummary() {

        try {
            List<String> lines =
                    Files.readAllLines(Path.of(fileName));

            int totalStudents = 0;
            int capgeminiCount = 0;
            int accentureCount = 0;
            int tcsCount = 0;

            for (int i = 1; i < lines.size(); i++) {
                String[] data = lines.get(i).split(",", -1);

                if (data.length >= 8) {
                    totalStudents++;

                    if (data[5].equals("Eligible")) {
                        capgeminiCount++;
                    }

                    if (data[6].equals("Eligible")) {
                        accentureCount++;
                    }

                    if (data[7].equals("Eligible")) {
                        tcsCount++;
                    }
                }
            }

            System.out.println("\n===== PLACEMENT SUMMARY =====");
            System.out.println("Total students: " + totalStudents);
            System.out.println("Capgemini eligible: " + capgeminiCount);
            System.out.println("Accenture eligible: " + accentureCount);
            System.out.println("TCS eligible: " + tcsCount);

        } catch (IOException e) {
            System.out.println("No student records found yet.");
        }
    }
}
