using System.Net;
using System.Text.RegularExpressions;
using KtxNgheAn.Web.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace KtxNgheAn.Web.Tests;

/// <summary>
/// Chạy ứng dụng thật trong bộ nhớ trên một cơ sở dữ liệu SQL Server riêng cho kiểm thử
/// (KtxNgheAnMvc_Test), tạo mới mỗi lần chạy bằng migration + dữ liệu mẫu.
/// </summary>
public sealed class KtxAppFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string AdminPassword = "Test@Admin2026";
    public const string StudentPassword = "Test@SinhVien2026";
    public static readonly string[] StudentAccounts = ["SV260001", "SV260003", "SV260004", "SV260402"];

    public static string ConnectionString =>
        Environment.GetEnvironmentVariable("KTX_TEST_DB")
        ?? @"Server=.\SQLEXPRESS;Database=KtxNgheAnMvc_Test;Trusted_Connection=True;TrustServerCertificate=True";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureAppConfiguration((_, cfg) =>
        {
            var settings = new Dictionary<string, string?>
            {
                ["ConnectionStrings:KtxDb"] = ConnectionString,
                ["Database:MigrateOnStartup"] = "true",
                ["Database:SeedDemoData"] = "true",
                ["Seed:AdminPassword"] = AdminPassword,
                ["Seed:StudentPassword"] = StudentPassword,
                ["RateLimit:PerMinute"] = "1000",
            };
            for (var i = 0; i < StudentAccounts.Length; i++) settings[$"Seed:StudentAccounts:{i}"] = StudentAccounts[i];
            cfg.AddInMemoryCollection(settings);
        });
    }

    public async Task InitializeAsync()
    {
        // Xóa cơ sở dữ liệu kiểm thử cũ trước khi ứng dụng khởi động (khởi động sẽ migrate và nạp dữ liệu mẫu).
        var options = new DbContextOptionsBuilder<KtxDbContext>().UseSqlServer(ConnectionString).Options;
        await using (var db = new KtxDbContext(options)) await db.Database.EnsureDeletedAsync();
        _ = Server;
    }

    Task IAsyncLifetime.DisposeAsync() => Task.CompletedTask;

    public AsyncServiceScope Scope() => Services.CreateAsyncScope();

    public HttpClient Browser() => CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false, HandleCookies = true });
}

[CollectionDefinition(Name)]
public sealed class AppCollection : ICollectionFixture<KtxAppFactory>
{
    public const string Name = "Ứng dụng KTX";
}

public static partial class Http
{
    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenPattern();

    public static async Task<string> TokenAsync(this HttpClient client, string formUrl)
    {
        var html = await client.GetStringAsync(formUrl);
        var m = TokenPattern().Match(html);
        Assert.True(m.Success, "Không tìm thấy mã chống giả mạo trên " + formUrl);
        return WebUtility.HtmlDecode(m.Groups[1].Value);
    }

    public static async Task<HttpResponseMessage> PostFormAsync(this HttpClient client, string url, Dictionary<string, string> data, string? formUrl = null)
    {
        data["__RequestVerificationToken"] = await client.TokenAsync(formUrl ?? url);
        return await client.PostAsync(url, new FormUrlEncodedContent(data));
    }

    public static async Task<HttpClient> LoginAsync(this KtxAppFactory app, string user, string password)
    {
        var c = app.Browser();
        var r = await c.PostFormAsync("/tai-khoan/dang-nhap", new() { ["UserName"] = user, ["Password"] = password });
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        return c;
    }
}
