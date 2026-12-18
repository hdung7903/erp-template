package com.hdung7903.erp;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;
public class CreateDb {
    public static void main(String[] args) throws Exception {
        try (Connection conn = DriverManager.getConnection("jdbc:postgresql://localhost:5432/postgres", "postgres", "1234");
             Statement stmt = conn.createStatement()) {
            stmt.executeUpdate("CREATE DATABASE erp");
            System.out.println("Database created.");
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
