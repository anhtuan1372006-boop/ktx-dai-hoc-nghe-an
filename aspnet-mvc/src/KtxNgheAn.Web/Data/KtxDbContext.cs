using KtxNgheAn.Web.Models.Entities;
using Microsoft.EntityFrameworkCore;

namespace KtxNgheAn.Web.Data;

public class KtxDbContext(DbContextOptions<KtxDbContext> options) : DbContext(options)
{
    public DbSet<Room> Rooms => Set<Room>();
    public DbSet<Amenity> Amenities => Set<Amenity>();
    public DbSet<RoomAmenity> RoomAmenities => Set<RoomAmenity>();
    public DbSet<Student> Students => Set<Student>();
    public DbSet<FeePolicy> FeePolicies => Set<FeePolicy>();
    public DbSet<UserAccount> UserAccounts => Set<UserAccount>();
    public DbSet<StayApplication> StayApplications => Set<StayApplication>();
    public DbSet<ApplicationEvent> ApplicationEvents => Set<ApplicationEvent>();
    public DbSet<Contract> Contracts => Set<Contract>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<InvoiceItem> InvoiceItems => Set<InvoiceItem>();
    public DbSet<MeterReading> MeterReadings => Set<MeterReading>();
    public DbSet<UtilityPrice> UtilityPrices => Set<UtilityPrice>();
    public DbSet<RepairRequest> RepairRequests => Set<RepairRequest>();
    public DbSet<RepairUpdate> RepairUpdates => Set<RepairUpdate>();
    public DbSet<DormRule> DormRules => Set<DormRule>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Room>(e =>
        {
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_Rooms_Floor", "[Floor] BETWEEN 1 AND 20");
                t.HasCheckConstraint("CK_Rooms_BedCount", "[BedCount] BETWEEN 1 AND 12");
                t.HasCheckConstraint("CK_Rooms_MonthlyFee", "[MonthlyFee] >= 0");
            });
            e.HasIndex(r => r.Floor);
        });

        b.Entity<RoomAmenity>(e =>
        {
            e.HasKey(x => new { x.RoomCode, x.AmenityCode });
            e.HasOne(x => x.Room).WithMany(r => r.Amenities).HasForeignKey(x => x.RoomCode).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Amenity).WithMany(a => a.Rooms).HasForeignKey(x => x.AmenityCode);
        });

        b.Entity<Student>(e =>
        {
            e.HasOne(s => s.Room).WithMany(r => r.Residents).HasForeignKey(s => s.RoomCode);
            // Một giường chỉ có một sinh viên: ràng buộc ngay trong cơ sở dữ liệu.
            e.HasIndex(s => new { s.RoomCode, s.BedNumber }).IsUnique()
                .HasFilter("[RoomCode] IS NOT NULL AND [BedNumber] IS NOT NULL")
                .HasDatabaseName("UX_Students_RoomBed");
            e.HasIndex(s => s.Status);
            e.HasIndex(s => s.FullName);
            e.HasIndex(s => s.Nationality);
            e.HasIndex(s => s.CourseStartYear);
            e.HasOne(s => s.FeePolicy).WithMany(p => p.Students).HasForeignKey(s => s.FeePolicyId);
            e.ToTable(t => t.HasCheckConstraint("CK_Students_RoomBed",
                "([Status] = 2 AND [RoomCode] IS NOT NULL AND [BedNumber] IS NOT NULL) OR ([Status] <> 2 AND [RoomCode] IS NULL AND [BedNumber] IS NULL)"));
        });

        b.Entity<FeePolicy>(e =>
        {
            e.HasIndex(p => p.Name).IsUnique();
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_FeePolicies_Discount", "[RoomFeeDiscountPercent] BETWEEN 0 AND 100");
                t.HasCheckConstraint("CK_FeePolicies_Priority", "[AllocationPriority] BETWEEN 0 AND 10");
            });
        });

        b.Entity<UserAccount>(e =>
        {
            e.HasIndex(a => a.UserName).IsUnique();
            e.HasIndex(a => a.StudentId).IsUnique().HasFilter("[StudentId] IS NOT NULL");
            e.HasOne(a => a.Student).WithOne(s => s.Account).HasForeignKey<UserAccount>(a => a.StudentId);
        });

        b.Entity<StayApplication>(e =>
        {
            e.HasIndex(a => a.Code).IsUnique();
            e.HasIndex(a => new { a.StudentId, a.Status });
            // Mỗi sinh viên chỉ có một hồ sơ đang xử lý; mỗi giường chỉ có một hồ sơ đang xử lý.
            e.HasIndex(a => a.StudentId).IsUnique().HasFilter("[Status] IN (1, 2)").HasDatabaseName("UX_Applications_OpenPerStudent");
            e.HasIndex(a => new { a.RoomCode, a.BedNumber }).IsUnique().HasFilter("[Status] IN (1, 2)").HasDatabaseName("UX_Applications_OpenPerBed");
            e.HasOne(a => a.Student).WithMany(s => s.Applications).HasForeignKey(a => a.StudentId);
            e.HasOne(a => a.Room).WithMany().HasForeignKey(a => a.RoomCode);
        });

        b.Entity<ApplicationEvent>()
            .HasOne(x => x.Application).WithMany(a => a.Events).HasForeignKey(x => x.ApplicationId).OnDelete(DeleteBehavior.Cascade);

        b.Entity<Contract>(e =>
        {
            e.HasIndex(c => c.Code).IsUnique();
            e.HasIndex(c => new { c.StudentId, c.Status });
            e.HasOne(c => c.Student).WithMany(s => s.Contracts).HasForeignKey(c => c.StudentId);
            e.HasOne(c => c.Room).WithMany().HasForeignKey(c => c.RoomCode);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_Contracts_Dates", "[EndDate] > [StartDate]");
                t.HasCheckConstraint("CK_Contracts_Fee", "[MonthlyFee] >= 0");
            });
        });

        b.Entity<Invoice>(e =>
        {
            e.HasIndex(i => i.Code).IsUnique();
            // Mỗi sinh viên chỉ có một hóa đơn mỗi kỳ: lập hóa đơn hai lần cũng không tạo trùng.
            e.HasIndex(i => new { i.StudentId, i.PeriodYear, i.PeriodMonth }).IsUnique();
            e.HasIndex(i => i.Status);
            e.HasOne(i => i.Student).WithMany(s => s.Invoices).HasForeignKey(i => i.StudentId);
            e.ToTable(t => t.HasCheckConstraint("CK_Invoices_Month", "[PeriodMonth] BETWEEN 1 AND 12"));
        });

        b.Entity<InvoiceItem>(e =>
        {
            e.HasOne(x => x.Invoice).WithMany(i => i.Items).HasForeignKey(x => x.InvoiceId).OnDelete(DeleteBehavior.Cascade);
            e.ToTable(t => t.HasCheckConstraint("CK_InvoiceItems_Amount", "[Amount] >= 0"));
        });

        b.Entity<MeterReading>(e =>
        {
            e.HasKey(m => new { m.PeriodYear, m.PeriodMonth, m.RoomCode });
            e.HasOne(m => m.Room).WithMany().HasForeignKey(m => m.RoomCode);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_Meters_Month", "[PeriodMonth] BETWEEN 1 AND 12");
                t.HasCheckConstraint("CK_Meters_Electric", "[ElectricEnd] IS NULL OR [ElectricEnd] >= [ElectricStart]");
                t.HasCheckConstraint("CK_Meters_Water", "[WaterEnd] IS NULL OR [WaterEnd] >= [WaterStart]");
            });
        });

        b.Entity<UtilityPrice>().HasIndex(p => p.EffectiveFrom).IsUnique();

        b.Entity<RepairRequest>(e =>
        {
            e.HasIndex(r => r.Code).IsUnique();
            e.HasIndex(r => r.Status);
            e.HasOne(r => r.Student).WithMany().HasForeignKey(r => r.StudentId);
            e.HasOne(r => r.Room).WithMany().HasForeignKey(r => r.RoomCode);
        });

        b.Entity<RepairUpdate>()
            .HasOne(x => x.RepairRequest).WithMany(r => r.Updates).HasForeignKey(x => x.RepairRequestId).OnDelete(DeleteBehavior.Cascade);

        b.Entity<ContactMessage>(e => e.HasIndex(m => new { m.IsHandled, m.CreatedAt }));

        b.Entity<Notification>(e =>
        {
            e.HasOne(n => n.Student).WithMany().HasForeignKey(n => n.StudentId);
            e.HasIndex(n => new { n.StudentId, n.CreatedAt });
        });

        // Không cho xóa dây chuyền: dữ liệu lưu trú và tài chính phải được giữ lại.
        // Chỉ các bảng chi tiết (tiện ích của phòng, lịch sử, dòng hóa đơn) được xóa theo bản ghi cha.
        var ownedDetails = new[] { typeof(RoomAmenity), typeof(ApplicationEvent), typeof(InvoiceItem), typeof(RepairUpdate) };
        foreach (var fk in b.Model.GetEntityTypes().SelectMany(e => e.GetForeignKeys()))
        {
            var cascade = ownedDetails.Contains(fk.DeclaringEntityType.ClrType) && fk.PrincipalEntityType.ClrType != typeof(Amenity);
            fk.DeleteBehavior = cascade ? DeleteBehavior.Cascade : DeleteBehavior.Restrict;
        }
    }
}
